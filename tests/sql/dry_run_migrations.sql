-- ========================================================
-- CLOCKROACH 2.0 — MIGRATION DRY RUN (NOTHING IS SAVED)
-- ========================================================
-- Runs the real additive migration inside a transaction and ROLLS IT BACK.
-- Use this to confirm the SQL works against the live schema without changing it.
-- Expected result: "Success. No rows returned" (or no error).
-- If it errors, nothing is kept either.
-- ========================================================

begin;
set local lock_timeout = '5s';
set local statement_timeout = '120s';

-- ========================================================
-- CLOCKROACH 2.0 — ADDITIVE MIGRATIONS
-- ========================================================
-- Safe to run on the current company workspace BEFORE rolling out the 2.0
-- extension. It only adds columns/tables/functions; it does not drop tables or
-- delete rows. Take a backup first (see docs/DATA_SAFETY.md).
--
-- Run supabase_security.sql only AFTER every employee is on the 2.0 extension;
-- that file tightens RLS and can break the old extension's invite flow.
-- ========================================================

-- 1. Pause / resume
alter table public.time_entries
  add column if not exists paused_seconds integer not null default 0;
alter table public.time_entries
  add column if not exists paused_at timestamp with time zone;

-- 2. Timesheet approvals
alter table public.time_entries
  add column if not exists approved_by text;
alter table public.time_entries
  add column if not exists approved_at timestamp with time zone;

-- 3. Daily worksheet
create table if not exists public.worksheet_tasks (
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

drop policy if exists "Worksheet read own" on public.worksheet_tasks;
create policy "Worksheet read own" on public.worksheet_tasks
    for select to authenticated using (lower(employee_email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "Worksheet insert own" on public.worksheet_tasks;
create policy "Worksheet insert own" on public.worksheet_tasks
    for insert to authenticated with check (lower(employee_email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "Worksheet update own" on public.worksheet_tasks;
create policy "Worksheet update own" on public.worksheet_tasks
    for update to authenticated using (lower(employee_email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "Worksheet delete own" on public.worksheet_tasks;
create policy "Worksheet delete own" on public.worksheet_tasks
    for delete to authenticated using (lower(employee_email) = lower(auth.jwt() ->> 'email'));

create index if not exists worksheet_tasks_person_day_idx
  on public.worksheet_tasks (employee_email, plan_date);

-- 4. Safe first-admin / employee registration RPC
-- Replaces the old "read the whole employee table" check. The 2.0 extension
-- uses this; the old extension keeps working because the old RLS is still in
-- place until supabase_security.sql runs.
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

-- 5. Server-side "reduce-only, last 4 entries" enforcement.
-- Admin actions (approvals, stopping someone else's timer) are exempt.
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

-- 6. Department parent FK: deleting a parent keeps children (sets to null).
-- Only orphaned/invalid parent references (which would break the FK anyway)
-- are cleared; no valid row is changed.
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



-- Everything above is rolled back. Nothing is saved.
rollback;
