-- ========================================================
-- CLOCKROACH 2.0 — FRESH INSTALL SCHEMA
-- ========================================================
-- Use this ONLY for a brand-new Supabase project with no Clockroach data.
--
-- NEVER run this file on the company workspace: it creates tables without
-- dropping them, but running it over existing data is not a supported upgrade
-- path. For an existing workspace, run supabase_migrations.sql first, deploy
-- the 2.0 extension, then run supabase_security.sql.
--
-- This file does not contain DROP TABLE statements. Take a backup anyway.
-- See docs/DATA_SAFETY.md and docs/RELEASE_PROCESS.md.
-- ========================================================

begin;

-- 1. CREATE TABLES
create table public.departments (
    department_id text primary key,
    department_name text not null unique,
    parent_department text references public.departments(department_name) on update cascade
);

create table public.employees (
    employee_id text primary key,
    email text not null unique,
    name text not null,
    department text references public.departments(department_name) on update cascade on delete set null,
    role text not null check (role in ('admin', 'manager', 'employee')),
    active boolean not null default true
);

create table public.projects (
    project_id text primary key,
    project_name text not null,
    department text not null, -- Comma-separated list of departments, e.g. "Development, Marketing"
    active boolean not null default true
);

create table public.task_presets (
    task_id text primary key,
    task_name text not null,
    department text references public.departments(department_name) on update cascade on delete set null,
    active boolean not null default true
);

create table public.time_entries (
    entry_id text primary key,
    employee_email text not null references public.employees(email) on update cascade on delete cascade,
    project_id text not null,
    project_name text not null,
    department text not null,
    task_description text not null,
    start_time timestamp with time zone not null,
    end_time timestamp with time zone,
    duration_minutes integer,
    paused_seconds integer not null default 0,
    paused_at timestamp with time zone,
    approved_by text,
    approved_at timestamp with time zone
);

-- 3. ENABLE ROW-LEVEL SECURITY (RLS)
alter table public.departments enable row level security;
alter table public.employees enable row level security;
alter table public.projects enable row level security;
alter table public.task_presets enable row level security;
alter table public.time_entries enable row level security;

-- 4. HELPER FUNCTION TO CHECK IF CURRENT USER IS ADMIN
create or replace function public.is_admin()
returns boolean security definer as $$
begin
  return exists (
    select 1 
    from public.employees 
    where email = auth.jwt() ->> 'email' 
      and role = 'admin' 
      and active = true
  );
end;
$$ language plpgsql;

-- 5. CREATE POLICIES

-- DEPARTMENTS Policies
create policy "Allow read access to authenticated users" on public.departments
    for select to authenticated using (true);

create policy "Allow admin write access" on public.departments
    for all to authenticated using (public.is_admin());

-- EMPLOYEES Policies
create policy "Allow read access to authenticated employees" on public.employees
    for select to authenticated using (true);

create policy "Allow registration of first user as admin" on public.employees
    for insert to authenticated with check (
        -- If no employee records exist yet, let anyone sign up as admin
        (not exists (select 1 from public.employees)) or
        public.is_admin()
    );

create policy "Allow admin modifications" on public.employees
    for update to authenticated using (public.is_admin());

create policy "Allow admin deletes" on public.employees
    for delete to authenticated using (public.is_admin());

-- PROJECTS Policies
create policy "Allow projects read access to authenticated" on public.projects
    for select to authenticated using (true);

create policy "Allow projects admin access" on public.projects
    for all to authenticated using (public.is_admin());

-- TASK PRESETS Policies
create policy "Allow tasks read access to authenticated" on public.task_presets
    for select to authenticated using (true);

create policy "Allow tasks admin access" on public.task_presets
    for all to authenticated using (public.is_admin());

-- TIME ENTRIES Policies
create policy "Allow users to read their own entries, admins read all" on public.time_entries
    for select to authenticated using (
        lower(employee_email) = lower(auth.jwt() ->> 'email') or public.is_admin()
    );

create policy "Allow users to log their own entries" on public.time_entries
    for insert to authenticated with check (
        lower(employee_email) = lower(auth.jwt() ->> 'email')
    );

create policy "Allow users to update their own entries, admins update all" on public.time_entries
    for update to authenticated using (
        lower(employee_email) = lower(auth.jwt() ->> 'email') or public.is_admin()
    );

create policy "Allow admins to delete entries" on public.time_entries
    for delete to authenticated using (public.is_admin());

-- 6. INSERT SEED DATA
insert into public.departments (department_id, department_name) values
('D1', 'Development'),
('D2', 'Marketing'),
('D3', 'Sales');

insert into public.projects (project_id, project_name, department, active) values
('P1', 'Project Alpha', 'Development, Marketing', true),
('P2', 'Project Beta', 'Development', true);

insert into public.task_presets (task_id, task_name, department, active) values
('T1', 'Research', 'Development', true),
('T2', 'Coding', 'Development', true),
('T3', 'Design', 'Development', true);

-- 6b. DAILY WORKSHEET (personal plan + check-in)
create table public.worksheet_tasks (
    task_id text primary key,
    employee_email text not null references public.employees(email) on update cascade on delete cascade,
    plan_date date not null,
    title text not null,
    project_id text,
    estimate_minutes integer,
    status text not null default 'planned' check (status in ('planned', 'done', 'skipped', 'carried')),
    carried_from date,
    started_entry_id text,
    completed_at timestamp with time zone,
    sort_order integer not null default 0,
    created_at timestamp with time zone not null default now()
);

alter table public.worksheet_tasks enable row level security;

create policy "Worksheet read own" on public.worksheet_tasks
    for select to authenticated using (lower(employee_email) = lower(auth.jwt() ->> 'email'));

create policy "Worksheet insert own" on public.worksheet_tasks
    for insert to authenticated with check (lower(employee_email) = lower(auth.jwt() ->> 'email'));

create policy "Worksheet update own" on public.worksheet_tasks
    for update to authenticated using (lower(employee_email) = lower(auth.jwt() ->> 'email'));

create policy "Worksheet delete own" on public.worksheet_tasks
    for delete to authenticated using (lower(employee_email) = lower(auth.jwt() ->> 'email'));

create index worksheet_tasks_person_day_idx on public.worksheet_tasks (employee_email, plan_date);

-- 7. COMPANY SETTINGS
create table public.company_settings (
    setting_key text primary key,
    setting_value text not null
);

alter table public.company_settings enable row level security;

create policy "Allow read access to all authenticated" on public.company_settings
    for select to authenticated using (true);

create policy "Allow full access to admins" on public.company_settings
    for all to authenticated using (public.is_admin());

insert into public.company_settings (setting_key, setting_value) values
('company_name', 'My Company'),
('notify_morning_time', '09:00'),
('notify_morning_enabled', 'false'),
('notify_lunch_start_time', '13:00'),
('notify_lunch_start_enabled', 'false'),
('notify_lunch_end_time', '14:00'),
('notify_lunch_end_enabled', 'false'),
('notify_evening_time', '18:00'),
('notify_evening_enabled', 'false');

-- ========================================================
-- 2.0 SECURITY HARDENING (safe to re-run)
-- ========================================================

-- Fix search_path and add manager helpers.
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
create policy "Employees read self, admins, managers"
  on public.employees for select to authenticated
  using (
    lower(email) = lower(auth.jwt() ->> 'email')
    or public.is_admin()
    or (public.is_manager() and department = public.current_employee_department())
  );

-- Direct inserts are admin-only; the first admin is created by register_employee().
drop policy if exists "Allow registration of first user as admin" on public.employees;
drop policy if exists "Employees insert admins only" on public.employees;
create policy "Employees insert admins only"
  on public.employees for insert to authenticated
  with check (public.is_admin());

-- Settings: never expose integration secrets to non-admins.
drop policy if exists "Allow read access to all authenticated" on public.company_settings;
create policy "Settings read, secrets admins only"
  on public.company_settings for select to authenticated
  using (public.is_admin() or setting_key <> 'resend_api_key');

-- Time entries: own + admins + managers in the same department.
drop policy if exists "Allow users to read their own entries, admins read all" on public.time_entries;
create policy "Time entries read own, admins, managers"
  on public.time_entries for select to authenticated
  using (
    lower(employee_email) = lower(auth.jwt() ->> 'email')
    or public.is_admin()
    or (public.is_manager() and department = public.current_employee_department())
  );

-- Server-side enforcement of the "reduce only, last 4 entries" rule.
create or replace function public.enforce_time_entry_edits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_email text := lower(auth.jwt() ->> 'email');
  later_count integer;
begin
  -- Trusted server / service role (no end-user JWT) is not restricted here.
  if current_setting('request.jwt.claims', true) is null or jwt_email is null then
    return new;
  end if;
  if public.is_admin() then
    return new;
  end if;

  if lower(old.employee_email) <> jwt_email or lower(new.employee_email) <> jwt_email then
    raise exception 'You can only edit your own time entries';
  end if;

  if new.start_time <> old.start_time
     or new.project_id is distinct from old.project_id
     or new.task_description is distinct from old.task_description
     or new.department is distinct from old.department then
    raise exception 'Only the duration of an entry can be changed';
  end if;

  -- Completed entries: reduce-only + last four.
  if old.end_time is not null then
    if new.end_time > old.end_time then
      raise exception 'You can only reduce the duration of an entry, not increase it';
    end if;
    if coalesce(new.duration_minutes, 0) > coalesce(old.duration_minutes, 0) then
      raise exception 'You can only reduce the duration of an entry, not increase it';
    end if;
    if coalesce(new.paused_seconds, 0) <> coalesce(old.paused_seconds, 0) then
      raise exception 'Pause details cannot be changed after an entry is completed';
    end if;
    if new.approved_at is distinct from old.approved_at
       or new.approved_by is distinct from old.approved_by then
      raise exception 'Approvals can only be changed by an administrator';
    end if;
    select count(*) into later_count
      from public.time_entries t
      where lower(t.employee_email) = jwt_email
        and t.end_time is not null
        and t.start_time > old.start_time;
    if later_count > 3 then
      raise exception 'You can only edit your last 4 completed entries';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_time_entry_edits on public.time_entries;
create trigger enforce_time_entry_edits
  before update on public.time_entries
  for each row execute function public.enforce_time_entry_edits();

-- Safe first-user bootstrap: replaces the "read the whole employee table" check.
create or replace function public.register_employee(
  p_email text,
  p_name text default null,
  p_department text default null
)
returns public.employees
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_email text := lower(auth.jwt() ->> 'email');
  emp public.employees;
  total integer;
begin
  if jwt_email is null then
    raise exception 'Not authenticated';
  end if;
  if lower(p_email) <> jwt_email then
    raise exception 'Email mismatch';
  end if;

  select * into emp from public.employees where lower(email) = jwt_email limit 1;
  if emp.employee_id is not null then
    if not emp.active then
      raise exception 'Your account is inactive. Please contact your administrator.';
    end if;
    return emp;
  end if;

  select count(*) into total from public.employees;
  if total > 0 then
    raise exception 'Your email has not been added to this workspace. Please contact your administrator.';
  end if;

  insert into public.employees (employee_id, email, name, department, role, active)
  values (
    substr(md5(random()::text), 1, 8),
    p_email,
    coalesce(nullif(p_name, ''), 'Admin Owner'),
    coalesce(nullif(p_department, ''), 'Development'),
    'admin',
    true
  )
  returning * into emp;

  return emp;
end;
$$;

revoke all on function public.register_employee(text, text, text) from public;
grant execute on function public.register_employee(text, text, text) to authenticated;

-- Deleting a parent department should not fail or orphan children.
-- Clear orphaned parents before re-adding the foreign key.
update public.departments d
   set parent_department = null
 where d.parent_department is not null
   and not exists (select 1 from public.departments p where p.department_name = d.parent_department);

do $$
begin
  alter table public.departments drop constraint if exists departments_parent_department_fkey;
  alter table public.departments
    add constraint departments_parent_department_fkey
    foreign key (parent_department)
    references public.departments(department_name)
    on update cascade
    on delete set null;
exception
  when duplicate_object then null;
end $$;

commit;
