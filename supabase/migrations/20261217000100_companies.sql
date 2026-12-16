-- Many companies in one app: each company only ever sees its own data.
--
-- Every table gets a company_id. It fills itself in from the person saving the row,
-- so the app does not need to send it. A "restrictive" rule on every table then hides
-- all rows from other companies, on top of the existing role rules.
-- The data that is already here becomes the first company.

-- 0. The server-clock rules for clock-ins apply to signed-in people only,
--    not to the database's own maintenance (like the backfill below).
create or replace function public.attendance_use_server_time()
returns trigger language plpgsql set search_path = public
as $$
begin
  if auth.uid() is null or public.has_role(array['owner', 'hr_admin']) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.work_date not between current_date - 1 and current_date + 1 then
      raise exception 'You can only clock in for today.';
    end if;
    if new.clock_in is not null then new.clock_in := now(); end if;
    if new.clock_out is not null then new.clock_out := now(); end if;
    new.total_hours := 0;
  else
    new.employee_id := old.employee_id;
    new.employee_name := old.employee_name;
    new.work_date := old.work_date;
    new.total_hours := old.total_hours;
    if new.clock_in is distinct from old.clock_in and new.clock_in is not null then new.clock_in := now(); end if;
    if new.clock_out is distinct from old.clock_out and new.clock_out is not null then new.clock_out := now(); end if;
    if old.clock_out is not null and new.clock_out is null then new.clock_in := now(); end if;
  end if;
  return new;
end;
$$;

create or replace function public.punch_use_server_time()
returns trigger language plpgsql set search_path = public
as $$
begin
  if auth.uid() is null or public.has_role(array['owner', 'hr_admin']) then
    return new;
  end if;
  if new.work_date not between current_date - 1 and current_date + 1 then
    raise exception 'You can only clock in for today.';
  end if;
  new.punched_at := now();
  return new;
end;
$$;

drop trigger if exists punch_use_server_time on public.punch_events;
create trigger punch_use_server_time
  before insert on public.punch_events
  for each row execute function public.punch_use_server_time();

-- 1. Companies, with their details and branding.
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  license text,
  trn text,
  country text default 'United Arab Emirates',
  ref_prefix text,
  logo_url text,
  brand_color text,          -- main colour, e.g. #A52A2A
  created_at timestamptz not null default now()
);
alter table public.companies enable row level security;

-- 2. Tag every row with its company. Existing data goes to the first company.
do $$
declare
  v_company uuid;
  tbl text;
begin
  select id into v_company from public.companies order by created_at limit 1;
  if v_company is null then
    insert into public.companies (name, address, license, trn, country, ref_prefix)
    values ('Executive Enterprises LLC',
            'Business Bay, Commercial Tower, Level 14 • Dubai, United Arab Emirates',
            '884920', '100489392000003', 'United Arab Emirates', 'EE')
    returning id into v_company;
  end if;

  foreach tbl in array array[
    'employees', 'attendance_logs', 'punch_events', 'leave_requests', 'general_requests',
    'official_documents', 'chat_messages', 'employee_notifications', 'payroll_adjustments',
    'payslips', 'public_holidays', 'company_events', 'company_settings', 'calls', 'meetings',
    'meeting_invites', 'ai_usage', 'tasks'
  ] loop
    execute format('alter table public.%I add column if not exists company_id uuid references public.companies(id) on delete cascade', tbl);
    execute format('update public.%I set company_id = %L where company_id is null', tbl, v_company);
  end loop;
end $$;

-- 3. "Which company am I in?" (also works for deactivated people, so they still see
--    the "access turned off" message instead of "no record").
create or replace function public.my_company_id()
returns uuid language sql stable security definer set search_path = public
as $$
  select e.company_id from public.employees e where e.user_id = auth.uid() limit 1
$$;
revoke execute on function public.my_company_id() from public, anon;
grant execute on function public.my_company_id() to authenticated, service_role;

-- 4. Fill company_id in automatically and hide other companies' rows everywhere.
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'employees', 'attendance_logs', 'punch_events', 'leave_requests', 'general_requests',
    'official_documents', 'chat_messages', 'employee_notifications', 'payroll_adjustments',
    'payslips', 'public_holidays', 'company_events', 'company_settings', 'calls', 'meetings',
    'meeting_invites', 'ai_usage', 'tasks'
  ] loop
    execute format('alter table public.%I alter column company_id set not null', tbl);
    execute format('alter table public.%I alter column company_id set default public.my_company_id()', tbl);
    execute format('create index if not exists %I on public.%I (company_id)', tbl || '_company_idx', tbl);
    execute format('drop policy if exists "company: own company only" on public.%I', tbl);
    execute format(
      'create policy "company: own company only" on public.%I as restrictive for all to authenticated
         using (company_id = (select public.my_company_id()))
         with check (company_id = (select public.my_company_id()))', tbl);
  end loop;
end $$;

-- 5. Things that were unique across the whole app are now unique per company.
alter table public.employees drop constraint if exists employees_emp_code_key;
alter table public.employees add constraint employees_company_emp_code_key unique (company_id, emp_code);
alter table public.employees drop constraint if exists employees_username_key;
alter table public.employees add constraint employees_company_username_key unique (company_id, username);
alter table public.public_holidays drop constraint if exists public_holidays_holiday_date_key;
alter table public.public_holidays add constraint public_holidays_company_date_key unique (company_id, holiday_date);
-- (email stays unique across the app: it is how people sign in.)

-- One settings row per company (it used to allow only row 1).
alter table public.company_settings drop constraint if exists company_settings_id_check;
alter table public.company_settings add constraint company_settings_company_key unique (company_id);
create sequence if not exists public.company_settings_id_seq;
select setval('public.company_settings_id_seq', greatest((select max(id) from public.company_settings), 1));
alter table public.company_settings alter column id set default nextval('public.company_settings_id_seq');

-- 6. Company details: everyone in the company reads them; owner and HR admin edit them.
drop policy if exists "companies: members read" on public.companies;
create policy "companies: members read" on public.companies
  for select to authenticated using (id = (select public.my_company_id()));
drop policy if exists "companies: HR editors change" on public.companies;
create policy "companies: HR editors change" on public.companies
  for update to authenticated
  using (id = (select public.my_company_id()) and public.has_role(array['owner', 'hr_admin']))
  with check (id = (select public.my_company_id()));

-- 7. Functions that read data directly now stay inside the caller's company.
create or replace function public.working_days(p_start date, p_end date)
returns integer language sql stable security definer set search_path = public
as $$
  select count(*)::integer
  from generate_series(p_start, p_end, interval '1 day') as d(day)
  where extract(isodow from d.day)::integer <> all (
          coalesce((select weekend_days from public.company_settings where company_id = public.my_company_id()), '{6,7}')
        )
    and not exists (
          select 1 from public.public_holidays h
          where h.holiday_date = d.day::date and h.company_id = public.my_company_id()
        )
$$;

create or replace function public.staff_directory()
returns table(id uuid, name text, job_title text, department text)
language sql stable security definer set search_path = public
as $$
  select e.id, e.name::text, e.role::text, e.department::text
  from public.employees e
  where coalesce(e.is_activated, true)
    and public.my_employee_id() is not null
    and e.company_id = public.my_company_id()
  order by e.name
$$;

create or replace function public.decide_leave_request(p_request_id text, p_decision text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  r public.leave_requests;
  v_days integer;
  v_type text;
  v_decider text;
begin
  if not public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']) then
    raise exception 'You are not allowed to decide on leave requests.';
  end if;
  if p_decision not in ('Approved', 'Declined') then
    raise exception 'Decision must be Approved or Declined.';
  end if;

  select * into r from public.leave_requests where id::text = p_request_id for update;
  if not found or r.company_id is distinct from public.my_company_id() then
    raise exception 'Leave request not found.';
  end if;
  if r.status <> 'Pending' then
    raise exception 'This request was already %.', lower(r.status);
  end if;
  if r.employee_id::text = public.my_employee_id() and not public.has_role(array['owner']) then
    raise exception 'You cannot decide on your own leave request.';
  end if;

  v_days := case
              when r.start_date is not null and r.end_date is not null
                then public.working_days(r.start_date::date, r.end_date::date)
              else coalesce(r.days, 0)
            end;
  v_type := coalesce(r.type, 'Annual Leave');
  select name into v_decider from public.employees where user_id = auth.uid();

  update public.leave_requests
     set status = p_decision, days = v_days, decided_by = v_decider, decided_at = now()
   where id = r.id;

  if p_decision = 'Approved' then
    if v_type = 'Annual Leave' then
      update public.employees set leave_annual = greatest(coalesce(leave_annual, 0) - v_days, 0)
       where id::text = r.employee_id::text;
    elsif v_type = 'Sick Leave' then
      update public.employees set leave_sick = greatest(coalesce(leave_sick, 0) - v_days, 0)
       where id::text = r.employee_id::text;
    elsif v_type in ('Unpaid Leave', 'Hajj Leave') then
      update public.employees set leave_unpaid_taken = coalesce(leave_unpaid_taken, 0) + v_days
       where id::text = r.employee_id::text;
    end if;
  end if;

  insert into public.employee_notifications (company_id, employee_id, title, message)
  values (
    r.company_id,
    r.employee_id,
    'Leave request ' || lower(p_decision),
    format('Your %s from %s to %s (%s working day(s)) was %s by %s.',
           lower(v_type), r.start_date, r.end_date, v_days, lower(p_decision), coalesce(v_decider, 'HR'))
  );
end;
$$;

-- 8. A login is linked to an employee record only once its email is confirmed,
--    so nobody can sign up with someone else's work email and take their record.
create or replace function public.link_employee_on_signup()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.email_confirmed_at is null then
    return new;   -- linked on first sign-in instead (claim_employee_profile)
  end if;
  update public.employees
     set user_id = new.id
   where user_id is null
     and lower(email) = lower(new.email);
  return new;
end;
$$;
revoke execute on function public.link_employee_on_signup() from public, anon, authenticated;

-- 9. Start a new company: the person signing up becomes its owner.
create or replace function public.create_company(p_company_name text, p_your_name text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  v_company uuid;
  v_email text := lower(auth.jwt() ->> 'email');
  v_name text := trim(coalesce(p_company_name, ''));
begin
  if auth.uid() is null or v_email is null then
    raise exception 'Please sign in first.';
  end if;
  if v_name = '' or trim(coalesce(p_your_name, '')) = '' then
    raise exception 'Enter the company name and your name.';
  end if;
  if length(v_name) > 120 or length(p_your_name) > 120 then
    raise exception 'That name is too long.';
  end if;
  if exists (select 1 from public.employees where user_id = auth.uid() or lower(email) = v_email) then
    raise exception 'This email already belongs to a company.';
  end if;

  insert into public.companies (name, ref_prefix)
  values (v_name, coalesce(nullif(upper(left(regexp_replace(v_name, '[^A-Za-z]', '', 'g'), 3)), ''), 'HR'))
  returning id into v_company;

  insert into public.company_settings (company_id) values (v_company);

  insert into public.employees (company_id, user_id, emp_code, name, role, department, email, system_role, is_activated, salary)
  values (v_company, auth.uid(), 'EMP-001', trim(p_your_name), 'Owner', 'Executive Board', v_email, 'owner', true, 0);

  return v_company;
end;
$$;
revoke execute on function public.create_company(text, text) from public, anon;
grant execute on function public.create_company(text, text) to authenticated;

-- 10. Chat files: management only sees files of its own company's chats.
drop policy if exists "chat files: upload to own chat" on storage.objects;
create policy "chat files: upload to own chat" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-attachments' and (
      (storage.foldername(name))[1] = 'emp_' || public.my_employee_id()
      or (public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']) and exists (
            select 1 from public.employees e
            where e.company_id = public.my_company_id()
              and (storage.foldername(name))[1] = 'mgmt_' || e.id::text))
    )
  );

drop policy if exists "chat files: read own chat or management" on storage.objects;
create policy "chat files: read own chat or management" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-attachments' and (
      (storage.foldername(name))[1] in ('emp_' || public.my_employee_id(), 'mgmt_' || public.my_employee_id())
      or (public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']) and exists (
            select 1 from public.employees e
            where e.company_id = public.my_company_id()
              and (storage.foldername(name))[1] in ('emp_' || e.id::text, 'mgmt_' || e.id::text)))
    )
  );

-- 11. Company logos: anyone can view a logo; owner and HR admin upload their own company's.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-logos', 'company-logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "logos: HR editors upload" on storage.objects;
create policy "logos: HR editors upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'company-logos'
    and (storage.foldername(name))[1] = public.my_company_id()::text
    and public.has_role(array['owner', 'hr_admin'])
  );

-- 12. "Who is online" is per company.
alter policy "calls: join own call channel" on realtime.messages
  using (
    extension = any (array['broadcast', 'presence'])
    and (
      (realtime.topic() = 'staff-online:' || public.my_company_id()::text and public.my_employee_id() is not null)
      or exists (
        select 1 from public.calls c
        where 'call:' || c.id::text = realtime.topic()
          and (public.my_employee_id() = c.caller_id::text or public.my_employee_id() = c.callee_id::text)
      )
    )
  );

alter policy "calls: send on own call channel" on realtime.messages
  with check (
    extension = any (array['broadcast', 'presence'])
    and (
      (realtime.topic() = 'staff-online:' || public.my_company_id()::text and public.my_employee_id() is not null)
      or exists (
        select 1 from public.calls c
        where 'call:' || c.id::text = realtime.topic()
          and (public.my_employee_id() = c.caller_id::text or public.my_employee_id() = c.callee_id::text)
      )
    )
  );
