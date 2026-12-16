-- 1. Each company's own sign-in link: <site>/c/<slug>, showing its logo, name and colours.
alter table public.companies
  add column if not exists slug text,
  add column if not exists documents jsonb not null default '{}'::jsonb;

alter table public.companies drop constraint if exists companies_slug_format;
alter table public.companies
  add constraint companies_slug_format check (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$');
create unique index if not exists companies_slug_key on public.companies (slug);

-- Before sign-in nobody can read companies, so the sign-in page asks this
-- function, which gives out only what the page shows.
create or replace function public.company_by_slug(p_slug text)
returns table (name text, address text, logo_url text, brand_color text, theme jsonb)
language sql stable security definer set search_path = public
as $$
  select c.name, c.address, c.logo_url, c.brand_color, c.theme
  from public.companies c
  where c.slug = lower(trim(p_slug));
$$;
revoke execute on function public.company_by_slug(text) from public;
grant execute on function public.company_by_slug(text) to anon, authenticated;

-- 2. When an advance or loan was approved or declined (printed on its receipt).
alter table public.general_requests add column if not exists decided_at timestamptz;

-- 3. Private files for papers: the signature and stamp pictures. Only people
--    of the same company can open them; only owners and HR admins can add them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-files', 'company-files', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "company files: members read" on storage.objects;
create policy "company files: members read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'company-files'
    and (storage.foldername(name))[1] = (select public.my_company_id())::text
  );

drop policy if exists "company files: HR editors upload" on storage.objects;
create policy "company files: HR editors upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'company-files'
    and (storage.foldername(name))[1] = (select public.my_company_id())::text
    and public.has_role(array['owner', 'hr_admin'])
  );
