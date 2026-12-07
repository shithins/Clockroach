-- ========================================================
-- CLOCKROACH 2.0 — RLS HARDENING
-- ========================================================
-- RUN THIS ONLY AFTER every employee is on the 2.0 extension.
-- The 2.0 extension works against the old permissive policies, so the safe
-- order is:
--   1) backup
--   2) supabase_migrations.sql
--   3) deploy 2.0 to testers, then to everyone
--   4) supabase_security.sql
--
-- This file changes access rules only. It does not modify or delete rows.
-- See docs/DATA_SAFETY.md and docs/RELEASE_PROCESS.md.
-- ========================================================

begin;

-- Helpers (search_path pinned).
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.employees
    where lower(email) = lower(auth.jwt() ->> 'email')
      and role = 'admin'
      and active = true
  );
$$;

create or replace function public.is_manager()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.employees
    where lower(email) = lower(auth.jwt() ->> 'email')
      and role = 'manager'
      and active = true
  );
$$;

create or replace function public.current_employee_department()
returns text
language sql
security definer
set search_path = public
as $$
  select department from public.employees
  where lower(email) = lower(auth.jwt() ->> 'email')
    and active = true
  limit 1;
$$;

-- Employees: self + admins + managers in the same department.
drop policy if exists "Allow read access to authenticated employees" on public.employees;
drop policy if exists "Employees read self, admins, managers" on public.employees;
create policy "Employees read self, admins, managers"
  on public.employees for select to authenticated
  using (
    lower(email) = lower(auth.jwt() ->> 'email')
    or public.is_admin()
    or (public.is_manager() and department = public.current_employee_department())
  );

-- Direct employee inserts are admin-only; the first admin is created by
-- register_employee() (security definer).
drop policy if exists "Allow registration of first user as admin" on public.employees;
drop policy if exists "Employees insert admins only" on public.employees;
create policy "Employees insert admins only"
  on public.employees for insert to authenticated
  with check (public.is_admin());

-- Settings: never expose integration secrets to non-admins.
drop policy if exists "Allow read access to all authenticated" on public.company_settings;
drop policy if exists "Settings read, secrets admins only" on public.company_settings;
create policy "Settings read, secrets admins only"
  on public.company_settings for select to authenticated
  using (public.is_admin() or setting_key <> 'resend_api_key');

-- Time entries: own + admins + managers in the same department.
drop policy if exists "Allow users to read their own entries, admins read all" on public.time_entries;
drop policy if exists "Time entries read own, admins, managers" on public.time_entries;
create policy "Time entries read own, admins, managers"
  on public.time_entries for select to authenticated
  using (
    lower(employee_email) = lower(auth.jwt() ->> 'email')
    or public.is_admin()
    or (public.is_manager() and department = public.current_employee_department())
  );

commit;
