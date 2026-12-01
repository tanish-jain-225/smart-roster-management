-- Run this in the Supabase SQL Editor to grant table privileges on your
-- existing 12 tables to anon, authenticated, and service_role.
-- Fixes Postgres error 42501 ("permission denied for table ...").

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.pods,
  public.employees,
  public.user_roles,
  public.brands,
  public.processes,
  public.brand_processes,
  public.assignments,
  public.rosters,
  public.roster_entries,
  public.leaves,
  public.public_holidays,
  public.conflicts
TO anon, authenticated, service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'pods',
    'employees',
    'user_roles',
    'brands',
    'processes',
    'brand_processes',
    'assignments',
    'rosters',
    'roster_entries',
    'leaves',
    'public_holidays',
    'conflicts'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Allow full app access" ON public.%I', tbl);
    EXECUTE format(
      'CREATE POLICY "Allow full app access" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)',
      tbl
    );
  END LOOP;
END $$;
