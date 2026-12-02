# Smart Roster Management System

A Next.js, Supabase, and Gemini web app built to plan, generate, validate, and adjust monthly operations schedules across D2C brands, processes, and pods.

## Approach Note

The main design choice here is keeping client requirements separate from individual employee schedules. Brand and process rules live on `brand_processes`, employee availability and approved time off live on `employees` and `leaves`, and `assignments` links people to the `(brand, process)` pairs they cover. From there, `generateMonthlyRoster()` builds each employee's baseline month, promotes preferred weekly offs only when mandatory client coverage falls short, validates every operating slot across all brands, ranks same-pod backups when a gap cannot be avoided, and supports single-day edits and leave/rule changes without regenerating the entire month.

## Features and Sample Dataset Assumptions

The app ships with a realistic baseline dataset loaded from `smart-roster/supabase/seed.sql` (and resettable from the UI or `smart-roster/src/lib/sampleSeed.js`):

- 32 active employees split across 4 pods (`Pod Alpha`, `Pod Beta`, `Pod Gamma`, `Pod Delta`), each with a pod lead and varied weekly-off preferences.
- 20 D2C brands: 16 single-resource brands (80%) handled by one dedicated person, and 4 multi-resource brands (`LuminaBeauty`, `VogueThread`, `SmartHaven`, `NutriPeak`) where staff either split processes or share processes with `min_staff = 2`.
- 4 operational processes (`CS`, `ACC`, `Retention`, `NDR`) across 44 brand-process rules (`365_days`, `daily_except_holidays`, `no_sundays_no_holidays`, `weekdays_only`), 50 assignments, 3 public holidays, and 5 pre-logged leaves/comp-offs.
- Full management UI (`/api/management`) to add or update pods, pod leads, employees, brands, working rules, `min_staff`, assignments, leaves, comp-offs, and public holidays without touching code.
- Five views for different stakeholders (`Company-Wide`, `Pod-Wise`, `Brand-Wise`, `Process-Wise`, `Employee-Wise`), CSV export, dry-run validation before saving manual cell overrides, and an incremental mid-month change simulator.
- Publish guardrail (`HTTP 409`) that keeps a roster in draft if any critical coverage gap remains, alongside one-click same-pod backup assignment and optional Gemini conflict explanations (`/api/conflicts/explain`).

One explicit assumption in the baseline data: leaves and `unavailable` dates are treated as hard unavailability that the generator will not override, while employee `weekly_off_day` values act as preferences unless `Treat weekly off as hard constraint` is toggled on.

## Repo Layout

- `smart-roster/src/lib/rosterEngine.js`: roster generation, full-month validation, backup candidate ranking, and change-impact simulation.
- `smart-roster/src/lib/rosterData.js`: Supabase data loaders and persistence helpers.
- `smart-roster/src/app/api/`: Next.js App Router endpoints for workspace state, CRUD management, generation, entry overrides, live change simulation, conflict explanations, and health diagnostics.
- `smart-roster/src/components/`: React UI organized into a 4-step flow (`1. Team & Rules`, `2. Roster Views`, `3. Conflicts & Fixes`, `4. Handle Changes`).
- `smart-roster/supabase/`: 12-table PostgreSQL schema (`schema.sql`), table grants (`permissions.sql`), and seed data (`seed.sql`).
- `smart-roster/scripts/`: unit tests (`test-roster-engine.mjs`) and database seeder (`seed.mjs`).

## Local Setup

1. Install packages:

   ```bash
   cd smart-roster
   npm install
   ```

2. Create `smart-roster/.env.local` from `smart-roster/.env.example`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   SUPABASE_SECRET_KEY=your-supabase-secret-key
   GEMINI_API_KEY=your-gemini-api-key
   ```

3. Set up Supabase by running `smart-roster/supabase/schema.sql`, `smart-roster/supabase/permissions.sql`, and `smart-roster/supabase/seed.sql` in order inside the Supabase SQL Editor (or run `npm run seed` after `schema.sql` and `permissions.sql`).

4. Run the test suite, linter, and dev server:

   ```bash
   cd smart-roster
   npm test
   npm run lint
   npm run dev
   ```

   Then open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

1. Import `tanish-jain-225/smart-roster-management` in Vercel.
2. Set the Root Directory to `smart-roster`.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `GEMINI_API_KEY` to Vercel Environment Variables.
4. Deploy.

---

## Tell Us How You Think

### 1. How did you model employees, brands, processes, pods, and their relationships?

I split the schema into three clear layers in PostgreSQL (`smart-roster/supabase/schema.sql`):

- People and grouping live in `pods` and `employees`, where each employee points to a `pod_id` and stores a preferred `weekly_off_day` (`0=Sun` through `6=Sat`), and each pod points back to its `lead_employee_id`.
- Client requirements live in `brands`, `processes`, and the `brand_processes` join table (`working_rule`, `min_staff`, and optional `day_min_staff`). Keeping rules on `brand_processes` lets a single brand run Customer Support `365_days` with `min_staff = 2` while running Abandoned Cart on `no_sundays_no_holidays` with `min_staff = 1`.
- Allocation sits on `assignments` as `(employee_id, brand_id, process_id)`. One employee can cover all processes for one or more single-resource brands, or multiple employees can split or overlap processes on larger accounts.
- Monthly schedules and exceptions sit in `rosters`, `roster_entries` (one row per active employee per date), `leaves`, `public_holidays`, and `conflicts`.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?

`generateMonthlyRoster()` in `smart-roster/src/lib/rosterEngine.js` works in two passes and then runs `validateRoster()`:

- First, it assigns every active employee a baseline status for each day of the month: approved `leaves` (`planned_leave`, `comp_off`, `sick_leave`, `unavailable`) take highest precedence, then the employee's `weekly_off_day`, then `public_holiday` (when none of their assigned processes operate on that holiday), and otherwise `working`.
- Second, unless strict weekly-off mode is enabled, it loops through every operating `(brand, process)` slot on every day. If `working` headcount is below `required_staff`, it checks assigned staff who are off only because of their preferred `weekly_off_day` and pulls in as many as needed (`status = working`, `preference_overridden = true`).
- Finally, `validateRoster()` checks every operating slot (`actual_staff` vs `required_staff`), flags any manual override that schedules someone on an approved leave (`leave_conflict`), tracks weekly-off overrides and 7+ day work streaks as soft warnings, and only marks `isPublishReady: true` when critical conflicts hit `0`.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?

The engine doesn't branch on a hardcoded "single vs multi" flag; the behavior comes directly out of `assignments` and `brand_processes.min_staff`. A single-resource brand simply has all of its `(brand_id, process_id)` rows pointing to one `employee_id` (and in our dataset, specialists like Diya Nair manage two single-resource brands, `GlowVeda` and `AromaCraft`). Multi-resource brands either spread different processes across teammates (for example, `VogueThread` covers `CS`, `ACC`, and `NDR` across three specialists) or assign three people with staggered weekly offs to the same `CS` process (`LuminaBeauty` and `NutriPeak`, `min_staff = 2`). `BrandRosterView` derives the single/multi badge dynamically from assignments while `validateRoster()` enforces the exact same staffing check across all of them.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?

Because approved leaves and `unavailable` statuses are hard constraints, the employee's entry for that day stays off and is never overwritten. When `validateRoster()` checks every `(brand, process)` they are assigned to, `actual_staff` drops to `0` against `min_staff >= 1`, so it raises a `critical` `coverage_gap` conflict for each affected process and every brand that person owns (for example, Diya Nair's planned leave on Dec 10 creates 4 critical gaps across both `GlowVeda` and `AromaCraft`). `findBackupCandidates()` then scores other active staff, prioritizing teammates in the same pod who are working that day and carry fewer brand assignments, and surfaces them as one-click backup options on the conflict card.

### 5. How does your system handle conflicting requirements or insufficient staffing?

I separated hard operational constraints (client operating rules, `min_staff`, approved leaves) from soft preferences (`weekly_off_day` and consecutive working streaks). When a preferred weekly off conflicts with required client coverage, coverage takes priority automatically and a `warning` (`preference_overridden`) is attached so managers know who should receive a comp-off. When mandatory coverage itself cannot be met, the system refuses to mask the problem: it logs `critical` conflicts (`coverage_gap`, `insufficient_staffing`, or `leave_conflict`) with exact counts like `0/1` or `1/2`, blocks `Publish Roster` (`HTTP 409`) until fixed, ranks backups, and offers optional Gemini explanations.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?

I automated the tedious, error-prone checking: generating the full monthly grid, evaluating brand calendars and holidays, resolving soft weekly-off conflicts, checking cross-brand coverage impacts during `dryRun` cell edits, re-validating after mid-month leave or rule changes, and ranking potential backup staff. I kept leave approvals, manual day overrides, backup cross-assignments, `min_staff` changes, and final roster publishing under human control because deciding whether to pull a pod lead onto a client queue or ask an agent to move a weekly off requires judgment and team communication.

### 7. If the company doubled its team and brand count, what would you change about your solution?

Scaling to 60+ employees and 40+ brands (~2,000+ monthly entries) is still comfortable in Postgres, though I would make three targeted changes:

1. Replace the delete-and-reinsert in `persistRosterEntriesAndConflicts()` (`smart-roster/src/lib/rosterData.js`) with bulk `upsert` RPCs, and paginate or load the Company-Wide matrix by Pod so large grids stay fast in the browser.
2. Move from single-day statuses (`working`, `weekly_off`, etc.) to explicit shift blocks or time windows so partial-day overlaps across brands can be checked accurately, along with a max-brands cap in `findBackupCandidates()`.
3. Narrow single-day overrides in `POST /api/rosters/[id]/entries` so validation recomputes only the affected date instead of scanning the full 30/31-day month.

### 8. If you had one additional week to work on this, what would you improve first?

1. Track overridden weekly offs and weekend/holiday shifts across months to auto-suggest compensatory off days on dates where a brand already has spare capacity.
2. Wire Supabase Auth into the `user_roles` table already in `schema.sql` so Pod Leads can propose pod-level swaps and leave coverage while Operations Managers review and approve publishing.
3. Add Slack/email alerts when a published roster changes and support drag-and-drop backup reassignment directly inside the Brand-Wise matrix.
