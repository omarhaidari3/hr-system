-- The organizer must be able to read a meeting they just created
-- (before any invitations exist), or saving it fails with 403.
drop policy "meetings: members read" on public.meetings;
create policy "meetings: members read" on public.meetings for select to authenticated
  using (organizer_id::text = public.my_employee_id() or public.is_meeting_member(id));
