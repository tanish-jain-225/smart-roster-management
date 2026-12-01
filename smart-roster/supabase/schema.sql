-- Smart Roster Management System - Schema matching live Supabase tables

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Operational Pods
CREATE TABLE IF NOT EXISTS public.pods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  lead_employee_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Employees (0 = Sunday .. 6 = Saturday)
CREATE TABLE IF NOT EXISTS public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text UNIQUE,
  pod_id uuid REFERENCES public.pods(id) ON DELETE SET NULL,
  weekly_off_day integer NOT NULL DEFAULT 0 CHECK (weekly_off_day BETWEEN 0 AND 6),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pods_lead_employee_id_fkey'
  ) THEN
    ALTER TABLE public.pods
      ADD CONSTRAINT pods_lead_employee_id_fkey
      FOREIGN KEY (lead_employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 3. User Roles (links Supabase Auth users to employee roles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY,
  role text NOT NULL DEFAULT 'specialist',
  employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. D2C Client Brands
CREATE TABLE IF NOT EXISTS public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Operational Processes (CS, ACC, Retention, NDR)
CREATE TABLE IF NOT EXISTS public.processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Brand-Process Operating Rules & Minimum Staffing
CREATE TABLE IF NOT EXISTS public.brand_processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  process_id uuid NOT NULL REFERENCES public.processes(id) ON DELETE CASCADE,
  working_rule text NOT NULL DEFAULT 'daily_except_holidays',
  min_staff integer NOT NULL DEFAULT 1 CHECK (min_staff >= 1),
  UNIQUE (brand_id, process_id)
);

-- 7. Employee Assignments to Brand + Process
CREATE TABLE IF NOT EXISTS public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  process_id uuid NOT NULL REFERENCES public.processes(id) ON DELETE CASCADE,
  UNIQUE (employee_id, brand_id, process_id)
);

-- 8. Public Holidays
CREATE TABLE IF NOT EXISTS public.public_holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  holiday_date date NOT NULL UNIQUE,
  name text NOT NULL
);

-- 9. Planned Leaves & Comp-Offs
CREATE TABLE IF NOT EXISTS public.leaves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_date date NOT NULL,
  leave_type text NOT NULL,
  UNIQUE (employee_id, leave_date)
);

-- 10. Monthly Rosters
CREATE TABLE IF NOT EXISTS public.rosters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  year integer NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'draft',
  UNIQUE (month, year)
);

-- 11. Daily Roster Entries
CREATE TABLE IF NOT EXISTS public.roster_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roster_id uuid NOT NULL REFERENCES public.rosters(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  work_date date NOT NULL,
  status text NOT NULL,
  UNIQUE (roster_id, employee_id, work_date)
);

-- 12. Detected Conflicts & Coverage Gaps
CREATE TABLE IF NOT EXISTS public.conflicts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roster_id uuid NOT NULL REFERENCES public.rosters(id) ON DELETE CASCADE,
  brand_id uuid REFERENCES public.brands(id) ON DELETE SET NULL,
  process_id uuid REFERENCES public.processes(id) ON DELETE SET NULL,
  conflict_date date NOT NULL,
  conflict_type text NOT NULL,
  message text NOT NULL,
  severity text NOT NULL DEFAULT 'critical',
  created_at timestamptz NOT NULL DEFAULT now()
);
