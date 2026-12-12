-- =====================================================================
-- Close public access left over from the old system (applied 2026-12-13)
-- ---------------------------------------------------------------------
-- 1. The old view user_access_profiles showed every employee's name,
--    email and salary to anyone holding the public (anon) key, because
--    views skip the employees table's rules. Nobody may read it now.
-- 2. The old tasks table let anyone read, change or delete it. The
--    "Public task access" rule is removed; with Row Level Security on and
--    no rules left, only the Supabase dashboard can reach it.
-- 3. The old PIN login values (password_hash, pin_code) are blanked.
--    The app signs people in with Supabase Auth and never uses them.
-- =====================================================================

revoke all on public.user_access_profiles from anon, authenticated;

drop policy if exists "Public task access" on public.tasks;

update public.employees
   set password_hash = null, pin_code = null
 where password_hash is not null or pin_code is not null;
