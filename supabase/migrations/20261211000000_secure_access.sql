-- =====================================================================
-- HR Workspace: secure access rules
-- ---------------------------------------------------------------------
-- Run ONCE in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- It is safe to run again later (everything is "create or replace" /
-- "if not exists").
--
-- What it does:
--   1. Adds the columns the app needs (only if they're missing).
--   2. Links logins (auth.users) to employee records by email.
--   3. Turns on Row Level Security so each person can only read and
--      change what their role allows. This REPLACES any existing
--      policies on the HR tables.
--   4. Adds a safe "approve/decline leave" function that also updates
--      the leave balance.
--
-- BEFORE RUNNING: make sure YOUR OWN employee row exists with
-- system_role = 'owner' and your login email, or you'll lock yourself
-- out (see step 0 at the bottom of this file).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Columns the app relies on
-- ---------------------------------------------------------------------
alter table public.employees
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  add column if not exists system_role text not null default 'employee',
  add column if not exists is_activated boolean not null default true,
  add column if not exists status text default 'Active',
  add column if not exists phone text,
  add column if not exists location text,
  add column if not exists work_schedule text,
  add column if not exists birth_date date,
  add column if not exists national_id text,
  add column if not exists passport_number text,
  add column if not exists passport_expiry date,
  add column if not exists visa_status text,
  add column if not exists visa_expiry date,
  add column if not exists avatar text,
  add column if not exists leave_annual integer default 21,
  add column if not exists leave_sick integer default 14,
  add column if not exists leave_unpaid_taken integer default 0;

create unique index if not exists employees_user_id_key on public.employees (user_id);

alter table public.leave_requests
  add column if not exists type text not null default 'Annual Leave',
  add column if not exists days integer,
  add column if not exists department text,
  add column if not exists decided_by text,
  add column if not exists decided_at timestamptz;

alter table public.official_documents
  add column if not exists bank_name text,
  add column if not exists iban_number text,
  add column if not exists purpose text,
  add column if not exists ref_number text,
  add column if not exists approved_at timestamptz;

alter table public.employee_notifications
  add column if not exists is_read boolean not null default false;

-- ---------------------------------------------------------------------
-- 2. Who is the current user? (helper functions used by the rules)
--    "security definer" lets them read employees without looping
--    through the employees rules themselves.
-- ---------------------------------------------------------------------
create or replace function public.my_employee_id()
returns text
language sql stable security definer set search_path = public
as $$
  select e.id::text from public.employees e
  where e.user_id = auth.uid() and coalesce(e.is_activated, true)
  limit 1
$$;

create or replace function public.my_role()
returns text
language sql stable security definer set search_path = public
as $$
  select coalesce(e.system_role, 'employee') from public.employees e
  where e.user_id = auth.uid() and coalesce(e.is_activated, true)
  limit 1
$$;

create or replace function public.has_role(roles text[])
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.my_role() = any (roles), false)
$$;

create or replace function public.is_hr()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.has_role(array['owner', 'ceo', 'hr_admin'])
$$;

-- Links the signed-in login to the employee row with the same email
-- (used on first sign-in). Returns the employee row.
create or replace function public.claim_employee_profile()
returns setof public.employees
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;

  update public.employees
     set user_id = auth.uid()
   where user_id is null
     and lower(email) = lower(auth.jwt() ->> 'email');

  return query select * from public.employees where user_id = auth.uid();
end;
$$;

-- When a login is created (e.g. by an invitation), link it straight away.
create or replace function public.link_employee_on_signup()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  update public.employees
     set user_id = new.id
   where user_id is null
     and lower(email) = lower(new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_link_employee on auth.users;
create trigger on_auth_user_created_link_employee
  after insert on auth.users
  for each row execute function public.link_employee_on_signup();

-- Link logins that already exist.
update public.employees e
   set user_id = u.id
  from auth.users u
 where e.user_id is null
   and lower(e.email) = lower(u.email);

-- ---------------------------------------------------------------------
-- 3. Row Level Security
-- ---------------------------------------------------------------------
-- Remove every existing policy on the HR tables (old "allow all" rules
-- would otherwise keep everything open).
do $$
declare
  p record;
begin
  for p in
    select schemaname, tablename, policyname
      from pg_policies
     where schemaname = 'public'
       and tablename in ('employees', 'attendance_logs', 'punch_events', 'leave_requests',
                         'general_requests', 'official_documents', 'employee_notifications',
                         'chat_messages', 'company_events')
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

alter table public.employees              enable row level security;
alter table public.attendance_logs        enable row level security;
alter table public.punch_events           enable row level security;
alter table public.leave_requests         enable row level security;
alter table public.general_requests       enable row level security;
alter table public.official_documents     enable row level security;
alter table public.employee_notifications enable row level security;
alter table public.chat_messages          enable row level security;
alter table public.company_events         enable row level security;

-- Role groups used below:
--   HR editors  = owner, hr_admin              (add / edit employees)
--   HR          = owner, ceo, hr_admin         (salaries, documents, advances)
--   Management  = owner, ceo, hr_admin, manager (attendance, leave, chat)

-- employees -----------------------------------------------------------
create policy "employees: read own row" on public.employees
  for select to authenticated using (user_id = auth.uid());
create policy "employees: management reads all" on public.employees
  for select to authenticated using (public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']));
create policy "employees: HR editors insert" on public.employees
  for insert to authenticated
  with check (public.has_role(array['owner', 'hr_admin'])
              and (coalesce(system_role, 'employee') <> 'owner' or public.has_role(array['owner'])));
create policy "employees: HR editors update" on public.employees
  for update to authenticated
  using (public.has_role(array['owner', 'hr_admin']))
  with check (coalesce(system_role, 'employee') <> 'owner' or public.has_role(array['owner']));
create policy "employees: owner deletes" on public.employees
  for delete to authenticated using (public.has_role(array['owner']));

-- attendance_logs -----------------------------------------------------
create policy "attendance: read own or management" on public.attendance_logs
  for select to authenticated
  using (employee_id::text = public.my_employee_id() or public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']));
create policy "attendance: clock in for self" on public.attendance_logs
  for insert to authenticated with check (employee_id::text = public.my_employee_id());
create policy "attendance: update own or HR editors" on public.attendance_logs
  for update to authenticated
  using (employee_id::text = public.my_employee_id() or public.has_role(array['owner', 'hr_admin']));
create policy "attendance: HR editors delete" on public.attendance_logs
  for delete to authenticated using (public.has_role(array['owner', 'hr_admin']));

-- punch_events --------------------------------------------------------
create policy "punches: read own or management" on public.punch_events
  for select to authenticated
  using (employee_id::text = public.my_employee_id() or public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']));
create policy "punches: punch for self" on public.punch_events
  for insert to authenticated with check (employee_id::text = public.my_employee_id());
create policy "punches: HR editors fix" on public.punch_events
  for all to authenticated using (public.has_role(array['owner', 'hr_admin']));

-- leave_requests ------------------------------------------------------
-- (Approve/decline goes through decide_leave_request() below.)
create policy "leave: read own or management" on public.leave_requests
  for select to authenticated
  using (employee_id::text = public.my_employee_id() or public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']));
create policy "leave: request for self" on public.leave_requests
  for insert to authenticated
  with check (employee_id::text = public.my_employee_id() and status = 'Pending');
create policy "leave: HR editors fix" on public.leave_requests
  for update to authenticated using (public.has_role(array['owner', 'hr_admin']));

-- general_requests (advances / loans) ---------------------------------
create policy "requests: read own or HR" on public.general_requests
  for select to authenticated using (employee_id::text = public.my_employee_id() or public.is_hr());
create policy "requests: request for self" on public.general_requests
  for insert to authenticated
  with check (employee_id::text = public.my_employee_id() and status = 'Pending');
create policy "requests: HR decides" on public.general_requests
  for update to authenticated using (public.is_hr());

-- official_documents --------------------------------------------------
create policy "documents: read own or HR" on public.official_documents
  for select to authenticated using (employee_id::text = public.my_employee_id() or public.is_hr());
create policy "documents: request for self" on public.official_documents
  for insert to authenticated
  with check (employee_id::text = public.my_employee_id() and status = 'Pending');
create policy "documents: HR issues" on public.official_documents
  for update to authenticated using (public.is_hr());

-- employee_notifications ----------------------------------------------
create policy "notifications: read own or HR" on public.employee_notifications
  for select to authenticated using (employee_id::text = public.my_employee_id() or public.is_hr());
create policy "notifications: mark own as read" on public.employee_notifications
  for update to authenticated using (employee_id::text = public.my_employee_id());
create policy "notifications: management sends" on public.employee_notifications
  for insert to authenticated with check (public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']));

-- chat_messages -------------------------------------------------------
create policy "chat: read own conversation or management" on public.chat_messages
  for select to authenticated
  using (employee_id::text = public.my_employee_id() or public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']));
create policy "chat: employee writes in own conversation" on public.chat_messages
  for insert to authenticated
  with check (employee_id::text = public.my_employee_id() and sender = 'EMPLOYEE');
create policy "chat: management writes as HR" on public.chat_messages
  for insert to authenticated
  with check (public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']) and sender = 'HR');
create policy "chat: HR moderates" on public.chat_messages
  for update to authenticated using (public.is_hr());

-- company_events ------------------------------------------------------
create policy "events: staff read" on public.company_events
  for select to authenticated using (public.my_employee_id() is not null);
create policy "events: HR manages" on public.company_events
  for all to authenticated using (public.is_hr()) with check (public.is_hr());

-- Chat photo uploads: only signed-in employees (bucket "chat-attachments").
drop policy if exists "chat attachments: staff upload" on storage.objects;
create policy "chat attachments: staff upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'chat-attachments' and public.my_employee_id() is not null);

-- ---------------------------------------------------------------------
-- 4. Approve / decline leave (and update the balance in the same step)
-- ---------------------------------------------------------------------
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
  if not found then
    raise exception 'Leave request not found.';
  end if;
  if r.status <> 'Pending' then
    raise exception 'This request was already %.', lower(r.status);
  end if;
  if r.employee_id::text = public.my_employee_id() and not public.has_role(array['owner']) then
    raise exception 'You cannot decide on your own leave request.';
  end if;

  v_days := coalesce(r.days, (r.end_date::date - r.start_date::date) + 1);
  v_type := coalesce(r.type, 'Annual Leave');
  select name into v_decider from public.employees where user_id = auth.uid();

  update public.leave_requests
     set status = p_decision, days = v_days, decided_by = v_decider, decided_at = now()
   where id = r.id;

  if p_decision = 'Approved' then
    if v_type = 'Sick Leave' then
      update public.employees set leave_sick = greatest(coalesce(leave_sick, 0) - v_days, 0)
       where id::text = r.employee_id::text;
    elsif v_type = 'Unpaid Leave' then
      update public.employees set leave_unpaid_taken = coalesce(leave_unpaid_taken, 0) + v_days
       where id::text = r.employee_id::text;
    else
      update public.employees set leave_annual = greatest(coalesce(leave_annual, 0) - v_days, 0)
       where id::text = r.employee_id::text;
    end if;
  end if;

  insert into public.employee_notifications (employee_id, title, message)
  values (
    r.employee_id,
    'Leave request ' || lower(p_decision),
    format('Your %s from %s to %s (%s day(s)) was %s by %s.',
           lower(v_type), r.start_date, r.end_date, v_days, lower(p_decision), coalesce(v_decider, 'HR'))
  );
end;
$$;

-- Only signed-in users may call these functions.
revoke execute on function public.claim_employee_profile() from public, anon;
revoke execute on function public.decide_leave_request(text, text) from public, anon;
grant execute on function public.claim_employee_profile() to authenticated;
grant execute on function public.decide_leave_request(text, text) to authenticated;
grant execute on function public.my_employee_id(), public.my_role(), public.has_role(text[]), public.is_hr() to authenticated;

commit;

-- =====================================================================
-- 0. (Read before running) Make sure you have an owner account.
-- ---------------------------------------------------------------------
-- The old app treated any login WITHOUT an employee record as "owner".
-- That loophole is gone, so the owner needs a real employee row.
-- If you don't have one yet, run this FIRST (change the values):
--
--   insert into public.employees (emp_code, name, email, role, department, system_role, salary)
--   values ('OWNER-01', 'Your Name', 'you@yourcompany.com', 'Owner', 'Executive Board', 'owner', 0);
--
-- Or, if you already have a row, just make it the owner:
--
--   update public.employees set system_role = 'owner' where lower(email) = 'you@yourcompany.com';
-- =====================================================================
