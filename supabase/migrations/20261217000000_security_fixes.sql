-- Security fixes from the pre-launch check.

-- 1. Chat photos: before this, anyone on the internet could upload, replace or delete files,
--    and every chat photo had a public link. Now the bucket is private and only the people in a
--    conversation (and management) can see its photos.
drop policy if exists "Public storage delete" on storage.objects;
drop policy if exists "Public storage insert" on storage.objects;
drop policy if exists "Public storage read" on storage.objects;
drop policy if exists "Public storage update" on storage.objects;
drop policy if exists "Public upload avatars" on storage.objects;
drop policy if exists "Public upload chat files" on storage.objects;
drop policy if exists "chat attachments: staff upload" on storage.objects;

-- Photos and videos up to 25 MB. Nobody gets permission to replace or delete a sent file.
update storage.buckets
   set public = false,
       file_size_limit = 26214400,
       allowed_mime_types = array['image/*', 'video/*']
 where id = 'chat-attachments';

-- Files live in emp_<employee id>/ (sent by the employee) or mgmt_<employee id>/ (sent by HR).
create policy "chat files: upload to own chat" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-attachments' and (
      (storage.foldername(name))[1] = 'emp_' || public.my_employee_id()
      or ((storage.foldername(name))[1] like 'mgmt\_%'
          and public.has_role(array['owner', 'ceo', 'hr_admin', 'manager']))
    )
  );

create policy "chat files: read own chat or management" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-attachments' and (
      (storage.foldername(name))[1] in ('emp_' || public.my_employee_id(), 'mgmt_' || public.my_employee_id())
      or public.has_role(array['owner', 'ceo', 'hr_admin', 'manager'])
    )
  );

-- 2. Clock-in times come from the server clock, not the employee's device,
--    so nobody can fake their hours. HR editors can still correct times.
create or replace function public.attendance_use_server_time()
returns trigger language plpgsql set search_path = public
as $$
begin
  if public.has_role(array['owner', 'hr_admin']) then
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
    -- Re-opening a finished shift starts it again from now.
    if old.clock_out is not null and new.clock_out is null then new.clock_in := now(); end if;
  end if;
  return new;
end;
$$;

drop trigger if exists attendance_use_server_time on public.attendance_logs;
create trigger attendance_use_server_time
  before insert or update on public.attendance_logs
  for each row execute function public.attendance_use_server_time();

create or replace function public.punch_use_server_time()
returns trigger language plpgsql set search_path = public
as $$
begin
  if public.has_role(array['owner', 'hr_admin']) then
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
  before insert or update on public.punch_events
  for each row execute function public.punch_use_server_time();

-- 3. An HR admin can no longer edit or demote the owner.
alter policy "employees: HR editors update" on public.employees
  using (
    public.has_role(array['owner', 'hr_admin'])
    and (coalesce(system_role, 'employee') <> 'owner' or public.has_role(array['owner']))
  );

-- 4. Employees can only mark their notifications as read, not rewrite them.
revoke update on public.employee_notifications from authenticated, anon;
grant update (is_read) on public.employee_notifications to authenticated;

-- 5. Helper functions are for signed-in users only.
revoke execute on function public.has_role(text[]) from public, anon;
revoke execute on function public.is_hr() from public, anon;
revoke execute on function public.my_employee_id() from public, anon;
revoke execute on function public.my_role() from public, anon;
grant execute on function public.has_role(text[]) to authenticated, service_role;
grant execute on function public.is_hr() to authenticated, service_role;
grant execute on function public.my_employee_id() to authenticated, service_role;
grant execute on function public.my_role() to authenticated, service_role;
-- Runs only as a trigger when someone signs up; nobody needs to call it directly.
revoke execute on function public.link_employee_on_signup() from public, anon, authenticated;
