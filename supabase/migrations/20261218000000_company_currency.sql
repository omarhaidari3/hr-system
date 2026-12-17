-- Each company picks its own currency (Wasl started with AED for everyone).
-- Existing companies keep AED.
alter table public.companies add column if not exists currency text not null default 'AED';
alter table public.companies drop constraint if exists companies_currency_check;
alter table public.companies add constraint companies_currency_check check (currency ~ '^[A-Z]{3}$');
