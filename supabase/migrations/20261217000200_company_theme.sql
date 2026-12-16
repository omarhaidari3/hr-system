-- Company design choices (font, text colour, background, corners, side menu,
-- textures). Owners and HR admins already may update their own company row.
alter table public.companies
  add column if not exists theme jsonb not null default '{}'::jsonb;
