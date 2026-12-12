-- Meetings: scheduled or instant group calls (free, browser-to-browser).
-- Only the organizer and the invited people can see a meeting or join its room.

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  notes text check (char_length(notes) <= 2000),
  organizer_id uuid not null references public.employees(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  instant boolean not null default false,
  cancelled boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists meetings_starts_idx on public.meetings (starts_at);

create table if not exists public.meeting_invites (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  response text not null default 'pending' check (response in ('pending', 'accepted', 'declined')),
  primary key (meeting_id, employee_id)
);
create index if not exists meeting_invites_employee_idx on public.meeting_invites (employee_id);

-- Is the signed-in person the organizer or a guest of this meeting?
create or replace function public.is_meeting_member(mid uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.meetings m
    where m.id = mid and m.organizer_id::text = public.my_employee_id()
  ) or exists (
    select 1 from public.meeting_invites i
    where i.meeting_id = mid and i.employee_id::text = public.my_employee_id()
  )
$$;
revoke all on function public.is_meeting_member(uuid) from public, anon;
grant execute on function public.is_meeting_member(uuid) to authenticated;

create or replace function public.is_meeting_organizer(mid uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.meetings m
    where m.id = mid and m.organizer_id::text = public.my_employee_id()
  )
$$;
revoke all on function public.is_meeting_organizer(uuid) from public, anon;
grant execute on function public.is_meeting_organizer(uuid) to authenticated;

alter table public.meetings enable row level security;
alter table public.meeting_invites enable row level security;
revoke all on public.meetings, public.meeting_invites from anon;
grant select, insert, delete on public.meetings to authenticated;
grant update (title, notes, starts_at, ends_at, cancelled) on public.meetings to authenticated;
grant select, insert, delete on public.meeting_invites to authenticated;
grant update (response) on public.meeting_invites to authenticated;

create policy "meetings: members read" on public.meetings
  for select to authenticated using (public.is_meeting_member(id));
create policy "meetings: organize as yourself" on public.meetings
  for insert to authenticated with check (organizer_id::text = public.my_employee_id());
create policy "meetings: organizer edits" on public.meetings
  for update to authenticated using (organizer_id::text = public.my_employee_id());
create policy "meetings: organizer deletes" on public.meetings
  for delete to authenticated using (organizer_id::text = public.my_employee_id());

create policy "meeting invites: members read" on public.meeting_invites
  for select to authenticated using (public.is_meeting_member(meeting_id));
create policy "meeting invites: organizer invites" on public.meeting_invites
  for insert to authenticated with check (public.is_meeting_organizer(meeting_id));
create policy "meeting invites: organizer removes" on public.meeting_invites
  for delete to authenticated using (public.is_meeting_organizer(meeting_id));
create policy "meeting invites: answer your own" on public.meeting_invites
  for update to authenticated using (employee_id::text = public.my_employee_id());

-- Private meeting rooms: "meeting:<id>", only for the organizer and guests.
create policy "meetings: join meeting room" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and exists (
      select 1 from public.meetings m
      where 'meeting:' || m.id::text = realtime.topic() and public.is_meeting_member(m.id)
    )
  );

create policy "meetings: talk in meeting room" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and exists (
      select 1 from public.meetings m
      where 'meeting:' || m.id::text = realtime.topic() and public.is_meeting_member(m.id)
    )
  );
