-- Free voice & video calls between employees.
-- The call itself goes straight between the two browsers (WebRTC); the database
-- only rings the other person, keeps a call history, and lets the two browsers
-- find each other through private Realtime channels.

-- 1. Who can be called: names, job titles and departments of active staff.
--    (Employees can't read the employees table, so this shares only these fields.)
create or replace function public.staff_directory()
returns table (id uuid, name text, job_title text, department text)
language sql stable security definer set search_path = public
as $$
  select e.id, e.name::text, e.role::text, e.department::text
  from public.employees e
  where coalesce(e.is_activated, true)
    and public.my_employee_id() is not null
  order by e.name
$$;
revoke all on function public.staff_directory() from public, anon;
grant execute on function public.staff_directory() to authenticated;

-- 2. Call history. Each row is one call; the caller is always the signed-in person.
create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid not null references public.employees(id) on delete cascade,
  callee_id uuid not null references public.employees(id) on delete cascade,
  kind text not null default 'audio' check (kind in ('audio', 'video')),
  status text not null default 'ringing'
    check (status in ('ringing', 'answered', 'declined', 'missed', 'cancelled', 'busy', 'ended', 'failed')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  check (caller_id <> callee_id)
);
create index if not exists calls_caller_idx on public.calls (caller_id, created_at desc);
create index if not exists calls_callee_idx on public.calls (callee_id, created_at desc);

alter table public.calls enable row level security;
revoke all on public.calls from anon;
grant select, insert, update on public.calls to authenticated;

create policy "calls: people on the call read it" on public.calls
  for select to authenticated
  using (public.my_employee_id() in (caller_id::text, callee_id::text));

create policy "calls: start a call as yourself" on public.calls
  for insert to authenticated
  with check (caller_id::text = public.my_employee_id() and status = 'ringing');

create policy "calls: people on the call update it" on public.calls
  for update to authenticated
  using (public.my_employee_id() in (caller_id::text, callee_id::text))
  with check (public.my_employee_id() in (caller_id::text, callee_id::text));

-- Only the status and times may change after a call starts.
create or replace function public.calls_keep_people()
returns trigger language plpgsql set search_path = public as $$
begin
  new.caller_id := old.caller_id;
  new.callee_id := old.callee_id;
  new.kind := old.kind;
  new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists calls_keep_people on public.calls;
create trigger calls_keep_people before update on public.calls
  for each row execute function public.calls_keep_people();

-- 3. Private Realtime channels.
--    "call:<call id>"  : only the two people on that call can join it.
--    "staff-online"    : any active employee, to show who is online.
create policy "calls: join own call channel" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence') and (
      (realtime.topic() = 'staff-online' and public.my_employee_id() is not null)
      or exists (
        select 1 from public.calls c
        where 'call:' || c.id::text = realtime.topic()
          and public.my_employee_id() in (c.caller_id::text, c.callee_id::text)
      )
    )
  );

create policy "calls: send on own call channel" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence') and (
      (realtime.topic() = 'staff-online' and public.my_employee_id() is not null)
      or exists (
        select 1 from public.calls c
        where 'call:' || c.id::text = realtime.topic()
          and public.my_employee_id() in (c.caller_id::text, c.callee_id::text)
      )
    )
  );
