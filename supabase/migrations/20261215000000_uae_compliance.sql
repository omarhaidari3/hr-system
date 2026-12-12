-- UAE compliance: more document expiry dates, WPS salary file details,
-- UAE leave types and UAE default leave balances.

-- 1. Employee documents and WPS bank details
alter table public.employees
  add column if not exists emirates_id_expiry date,
  add column if not exists labour_card_number varchar,   -- MOHRE person ID (14 digits), used in the WPS file
  add column if not exists labour_card_expiry date,
  add column if not exists insurance_expiry date,        -- health insurance
  add column if not exists bank_routing_code varchar;    -- 9-digit routing code of the employee's bank (WPS agent ID)

-- UAE law: 30 days annual leave after the first year, up to 90 days sick leave a year.
alter table public.employees alter column leave_annual set default 30;
alter table public.employees alter column leave_sick set default 90;

-- 2. Company WPS details (one row table)
alter table public.company_settings
  add column if not exists mohre_establishment_id varchar,  -- 13 digits
  add column if not exists employer_routing_code varchar;   -- 9-digit routing code of the employer's bank / WPS agent

-- 3. Leave decisions know the UAE leave types.
--    Annual -> annual balance, Sick -> sick balance, Unpaid and Hajj -> unpaid days.
--    Maternity, parental, bereavement and study leave use no balance.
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

  -- Working days only: weekends and public holidays are not counted.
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

  insert into public.employee_notifications (employee_id, title, message)
  values (
    r.employee_id,
    'Leave request ' || lower(p_decision),
    format('Your %s from %s to %s (%s working day(s)) was %s by %s.',
           lower(v_type), r.start_date, r.end_date, v_days, lower(p_decision), coalesce(v_decider, 'HR'))
  );
end;
$$;
