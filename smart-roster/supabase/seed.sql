-- Realistic Sample Dataset aligned to the live 12-table Supabase schema
-- 4 Pods, 32 Employees (4 Pod Leads + 28 Specialists),
-- 4 Processes, 20 D2C Brands (16 single-resource = 80%, 4 multi-resource = 20%)

BEGIN;

TRUNCATE TABLE
  public.conflicts,
  public.roster_entries,
  public.rosters,
  public.leaves,
  public.public_holidays,
  public.assignments,
  public.brand_processes,
  public.brands,
  public.processes,
  public.user_roles,
  public.employees,
  public.pods
RESTART IDENTITY CASCADE;

-- 1. Pods
INSERT INTO public.pods (name) VALUES
  ('Pod Alpha'),
  ('Pod Beta'),
  ('Pod Gamma'),
  ('Pod Delta');

-- 2. Processes
INSERT INTO public.processes (name) VALUES
  ('Customer Support (CS)'),
  ('Abandoned Cart Conversions (ACC)'),
  ('Retention'),
  ('Non-Delivery Report Management (NDR)');

-- 3. Employees (32 total: 4 Pod Leads + 28 Specialists)
WITH pod_map AS (SELECT id, name FROM public.pods)
INSERT INTO public.employees (full_name, email, pod_id, weekly_off_day, is_active) VALUES
  -- Pod Alpha
  ('Aarav Mehta', 'aarav.mehta@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 0, true),
  ('Diya Nair', 'diya.nair@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 0, true),
  ('Rohan Kulkarni', 'rohan.kulkarni@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 2, true),
  ('Sneha Iyer', 'sneha.iyer@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 3, true),
  ('Kabir Sharma', 'kabir.sharma@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 0, true),
  ('Meera Joshi', 'meera.joshi@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 4, true),
  ('Vikram Rao', 'vikram.rao@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 1, true),
  ('Ananya Verma', 'ananya.verma@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Alpha'), 6, true),

  -- Pod Beta
  ('Siddharth Kapoor', 'siddharth.kapoor@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 0, true),
  ('Priya Menon', 'priya.menon@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 0, true),
  ('Arjun Desai', 'arjun.desai@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 2, true),
  ('Neha Gupta', 'neha.gupta@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 3, true),
  ('Karan Malhotra', 'karan.malhotra@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 5, true),
  ('Ishita Banerjee', 'ishita.banerjee@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 0, true),
  ('Nikhil Bhatia', 'nikhil.bhatia@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 1, true),
  ('Tanya Chatterjee', 'tanya.chatterjee@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Beta'), 4, true),

  -- Pod Gamma
  ('Devendra Singh', 'devendra.singh@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 0, true),
  ('Pooja Reddy', 'pooja.reddy@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 0, true),
  ('Aditya Saxena', 'aditya.saxena@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 2, true),
  ('Ritu Tiwari', 'ritu.tiwari@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 3, true),
  ('Harsh Vardhan', 'harsh.vardhan@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 6, true),
  ('Komal Agarwal', 'komal.agarwal@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 1, true),
  ('Manish Mishra', 'manish.mishra@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 4, true),
  ('Shreya Patel', 'shreya.patel@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Gamma'), 5, true),

  -- Pod Delta
  ('Varun Krishnan', 'varun.krishnan@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 0, true),
  ('Nandini Bose', 'nandini.bose@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 0, true),
  ('Pranav Gokhale', 'pranav.gokhale@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 2, true),
  ('Swati Hegde', 'swati.hegde@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 3, true),
  ('Yash Chopra', 'yash.chopra@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 5, true),
  ('Aishwarya Pillai', 'aishwarya.pillai@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 1, true),
  ('Gaurav Saini', 'gaurav.saini@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 4, true),
  ('Kavya Nambiar', 'kavya.nambiar@opsflow.io', (SELECT id FROM pod_map WHERE name = 'Pod Delta'), 6, true);

-- Set Pod Leads
UPDATE public.pods SET lead_employee_id = (SELECT id FROM public.employees WHERE email = 'aarav.mehta@opsflow.io') WHERE name = 'Pod Alpha';
UPDATE public.pods SET lead_employee_id = (SELECT id FROM public.employees WHERE email = 'siddharth.kapoor@opsflow.io') WHERE name = 'Pod Beta';
UPDATE public.pods SET lead_employee_id = (SELECT id FROM public.employees WHERE email = 'devendra.singh@opsflow.io') WHERE name = 'Pod Gamma';
UPDATE public.pods SET lead_employee_id = (SELECT id FROM public.employees WHERE email = 'varun.krishnan@opsflow.io') WHERE name = 'Pod Delta';

-- 4. Brands (20 brands: 16 single-resource = 80%, 4 multi-resource = 20%)
INSERT INTO public.brands (name) VALUES
  ('GlowVeda'), ('PureBotanics'), ('VelvetSkin'), ('AromaCraft'), ('LuminaBeauty'),
  ('UrbanLoom'), ('StrideWear'), ('KnitHaus'), ('DenimForge'), ('VogueThread'),
  ('VoltEdge'), ('NestAura'), ('SoundPulse'), ('BrewCraft'), ('SmartHaven'),
  ('VitalRoots'), ('ZenBites'), ('RoastTheory'), ('HydroFuel'), ('NutriPeak');

-- 5. Brand Processes & Operating Rules
INSERT INTO public.brand_processes (brand_id, process_id, working_rule, min_staff)
SELECT b.id, p.id,
  CASE
    WHEN b.name IN ('LuminaBeauty', 'SmartHaven', 'VelvetSkin') AND p.name = 'Customer Support (CS)' THEN '365_days'
    WHEN p.name IN ('Abandoned Cart Conversions (ACC)', 'Retention') THEN 'no_sundays_no_holidays'
    ELSE 'daily_except_holidays'
  END,
  CASE
    WHEN b.name IN ('LuminaBeauty', 'NutriPeak') AND p.name = 'Customer Support (CS)' THEN 2
    ELSE 1
  END
FROM public.brands b
JOIN public.processes p ON (
  (b.name NOT IN ('LuminaBeauty', 'VogueThread', 'SmartHaven', 'NutriPeak') AND p.name IN ('Customer Support (CS)', 'Abandoned Cart Conversions (ACC)'))
  OR (b.name IN ('LuminaBeauty', 'VogueThread', 'NutriPeak') AND p.name IN ('Customer Support (CS)', 'Abandoned Cart Conversions (ACC)', 'Non-Delivery Report Management (NDR)'))
  OR (b.name = 'SmartHaven' AND p.name IN ('Customer Support (CS)', 'Retention', 'Non-Delivery Report Management (NDR)'))
);

-- 6. Assignments (16 single-resource brands + 4 multi-resource brands)
INSERT INTO public.assignments (employee_id, brand_id, process_id)
SELECT e.id, bp.brand_id, bp.process_id
FROM public.brand_processes bp
JOIN public.brands b ON b.id = bp.brand_id
JOIN public.employees e ON (
  (b.name = 'GlowVeda' AND e.email = 'diya.nair@opsflow.io')
  OR (b.name = 'PureBotanics' AND e.email = 'rohan.kulkarni@opsflow.io')
  OR (b.name = 'VelvetSkin' AND e.email = 'sneha.iyer@opsflow.io')
  OR (b.name = 'AromaCraft' AND e.email = 'diya.nair@opsflow.io')
  OR (b.name = 'UrbanLoom' AND e.email = 'priya.menon@opsflow.io')
  OR (b.name = 'StrideWear' AND e.email = 'arjun.desai@opsflow.io')
  OR (b.name = 'KnitHaus' AND e.email = 'neha.gupta@opsflow.io')
  OR (b.name = 'DenimForge' AND e.email = 'karan.malhotra@opsflow.io')
  OR (b.name = 'VoltEdge' AND e.email = 'pooja.reddy@opsflow.io')
  OR (b.name = 'NestAura' AND e.email = 'aditya.saxena@opsflow.io')
  OR (b.name = 'SoundPulse' AND e.email = 'ritu.tiwari@opsflow.io')
  OR (b.name = 'BrewCraft' AND e.email = 'harsh.vardhan@opsflow.io')
  OR (b.name = 'VitalRoots' AND e.email = 'nandini.bose@opsflow.io')
  OR (b.name = 'ZenBites' AND e.email = 'pranav.gokhale@opsflow.io')
  OR (b.name = 'RoastTheory' AND e.email = 'swati.hegde@opsflow.io')
  OR (b.name = 'HydroFuel' AND e.email = 'yash.chopra@opsflow.io')
);

INSERT INTO public.assignments (employee_id, brand_id, process_id)
SELECT e.id, bp.brand_id, bp.process_id
FROM public.brand_processes bp
JOIN public.brands b ON b.id = bp.brand_id
JOIN public.processes p ON p.id = bp.process_id
JOIN public.employees e ON (
  -- LuminaBeauty
  (b.name = 'LuminaBeauty' AND p.name = 'Customer Support (CS)' AND e.email IN ('kabir.sharma@opsflow.io', 'meera.joshi@opsflow.io', 'ananya.verma@opsflow.io'))
  OR (b.name = 'LuminaBeauty' AND p.name IN ('Abandoned Cart Conversions (ACC)', 'Non-Delivery Report Management (NDR)') AND e.email = 'vikram.rao@opsflow.io')
  -- VogueThread
  OR (b.name = 'VogueThread' AND p.name = 'Customer Support (CS)' AND e.email IN ('ishita.banerjee@opsflow.io', 'nikhil.bhatia@opsflow.io'))
  OR (b.name = 'VogueThread' AND p.name = 'Abandoned Cart Conversions (ACC)' AND e.email = 'nikhil.bhatia@opsflow.io')
  OR (b.name = 'VogueThread' AND p.name = 'Non-Delivery Report Management (NDR)' AND e.email = 'tanya.chatterjee@opsflow.io')
  -- SmartHaven
  OR (b.name = 'SmartHaven' AND p.name = 'Customer Support (CS)' AND e.email IN ('komal.agarwal@opsflow.io', 'manish.mishra@opsflow.io'))
  OR (b.name = 'SmartHaven' AND p.name IN ('Retention', 'Non-Delivery Report Management (NDR)') AND e.email = 'shreya.patel@opsflow.io')
  -- NutriPeak
  OR (b.name = 'NutriPeak' AND p.name = 'Customer Support (CS)' AND e.email IN ('aishwarya.pillai@opsflow.io', 'gaurav.saini@opsflow.io', 'kavya.nambiar@opsflow.io'))
  OR (b.name = 'NutriPeak' AND p.name IN ('Abandoned Cart Conversions (ACC)', 'Non-Delivery Report Management (NDR)') AND e.email = 'kavya.nambiar@opsflow.io')
);

-- 7. Public Holidays
INSERT INTO public.public_holidays (holiday_date, name) VALUES
  ('2026-12-25', 'Christmas Day'),
  ('2027-01-01', 'New Year Day'),
  ('2027-01-26', 'Republic Day');

-- 8. Sample Planned Leaves & Comp-Offs
INSERT INTO public.leaves (employee_id, leave_date, leave_type) VALUES
  ((SELECT id FROM public.employees WHERE email = 'diya.nair@opsflow.io'), '2026-12-10', 'planned_leave'),
  ((SELECT id FROM public.employees WHERE email = 'kabir.sharma@opsflow.io'), '2026-12-14', 'comp_off'),
  ((SELECT id FROM public.employees WHERE email = 'ishita.banerjee@opsflow.io'), '2026-12-15', 'planned_leave'),
  ((SELECT id FROM public.employees WHERE email = 'komal.agarwal@opsflow.io'), '2026-12-18', 'planned_leave'),
  ((SELECT id FROM public.employees WHERE email = 'aishwarya.pillai@opsflow.io'), '2026-12-21', 'comp_off');

COMMIT;
