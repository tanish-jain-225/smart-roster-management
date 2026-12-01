# Smart Roster Management System

A full-stack Next.js, Supabase, and Gemini operations roster planning application built to plan, generate, validate, and manage monthly schedules across multiple D2C brands, operational processes, and pods.

## Repository Structure

```text
smart-roster-management/
├── README.md                               # Architecture, Setup & Design Reasoning
├── .gitignore
└── smart-roster/                           # Next.js 16 (App Router) application
    ├── .env.example                        # Environment variable template
    ├── package.json
    ├── scripts/
    │   ├── seed.mjs                        # Idempotent Node.js seeder (npm run seed)
    │   └── test-roster-engine.mjs          # Scheduling & validation unit tests (npm test)
    ├── supabase/
    │   ├── schema.sql                      # 12-table PostgreSQL schema
    │   ├── permissions.sql                 # Grants & RLS policies
    │   └── seed.sql                        # 32-employee, 20-brand sample dataset
    └── src/
        ├── proxy.js                        # Next.js 16 Supabase session proxy
        ├── lib/
        │   ├── rosterEngine.js             # Deterministic scheduler, validator & change evaluator
        │   ├── rosterData.js               # Supabase persistence & validation helpers
        │   └── rosterUtils.js              # Formatting, status metadata & CSV export
        ├── utils/
        │   ├── gemini.js                   # Server-side @google/genai conflict explainer
        │   └── supabase/                   # client.js, server.js, admin.js, proxy.js
        ├── app/
        │   ├── page.js                     # Application entry point
        │   └── api/
        │       ├── health/route.js         # Live Supabase & env diagnostics
        │       ├── workspace/route.js      # Full planning dataset loader
        │       ├── management/route.js     # Dynamic CRUD for team, brands, rules & leaves
        │       ├── conflicts/explain/route.js
        │       └── rosters/
        │           ├── route.js
        │           ├── generate/route.js
        │           └── [id]/
        │               ├── route.js
        │               ├── entries/route.js
        │               └── simulate-change/route.js
        └── components/
            ├── RosterWorkspace.js          # Main operations control center
            ├── SetupStatusPanel.js         # Connection & table readiness diagnostics
            ├── management/
            │   └── ManagementConsole.js    # Team, pods, brands, rules, assignments, leaves & holidays UI
            └── roster/
                ├── RosterMatrixTable.js    # Company-wide monthly matrix
                ├── PodRosterView.js        # Pod-wise view
                ├── BrandRosterView.js      # Brand-wise coverage matrix
                ├── ProcessRosterView.js    # Process-wise staffing matrix
                ├── EmployeeRosterView.js   # Individual monthly calendar
                ├── EntryEditModal.js       # Click-to-edit override with live dry-run preview
                ├── ChangeHandlerPanel.js   # Post-generation leave & rule change simulator
                └── ConflictResolutionPanel.js # Backup assignment & Gemini conflict assistant
```

## Approach Note

Instead of treating roster planning as a static calendar UI, this system models client-specific operating calendars (`brand_processes`) separately from employee schedules (`employees`, `leaves`, `roster_entries`) and links them through explicit `(employee_id, brand_id, process_id)` resource allocations (`assignments`). A deterministic two-pass scheduling and validation engine (`src/lib/rosterEngine.js`) computes baseline monthly assignments, distinguishes mandatory coverage constraints from weekly-off preferences, flags every coverage gap or staffing shortage with ranked same-pod backup candidates, and supports incremental post-generation edits and leave/rule changes without rebuilding unaffected days.

## Key Features Implemented

- **Dynamic Operations Management (`Team, Brands & Rules`)**: Full CRUD via `/api/management` for pods, pod leads, employees (32 seeded across 4 pods), brands (20 seeded: 16 single-resource = 80%, 4 multi-resource = 20%), processes (`CS`, `ACC`, `Retention`, `NDR`), brand-process working rules (`365_days`, `daily_except_holidays`, `no_sundays_no_holidays`, `weekdays_only`), `min_staff`, assignments, leaves/comp-offs, and public holidays.
- **Deterministic Monthly Roster Generation**: Generates a full month of daily employee statuses while checking every brand-process operating calendar against public holidays and weekly-off preferences.
- **5 Stakeholder Views**: Company-Wide Matrix, Pod-Wise View, Brand-Wise Coverage View (`actual/required` per process/day), Process-Wise View, and Employee-Wise Monthly Calendar + CSV export.
- **Live Manual Overrides & Post-Generation Change Handling**: Click any cell to preview multi-brand impact (`dryRun: true`) before saving; simulate or commit mid-month leaves and rule updates incrementally; resolve gaps via one-click backup assignment or Gemini AI explanations (`/api/conflicts/explain`).
- **Publish Guardrail**: Prevents publishing a roster (`409`) while unresolved critical conflicts remain.

## Local Setup

1. **Install dependencies**:
   ```bash
   cd smart-roster
   npm install
   ```

2. **Configure environment variables**:
   Copy `smart-roster/.env.example` to `smart-roster/.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (server-only)
   - `GEMINI_API_KEY` (server-only, used for conflict explanations)

3. **Initialize Supabase**:
   Run `smart-roster/supabase/schema.sql`, `smart-roster/supabase/permissions.sql`, and `smart-roster/supabase/seed.sql` in order in the Supabase SQL Editor (or run `npm run seed` after `schema.sql` and `permissions.sql`).

4. **Run tests & development server**:
   ```bash
   cd smart-roster
   npm test
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

1. Import `tanish-jain-225/smart-roster-management` in Vercel.
2. Set **Root Directory** to `smart-roster`.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `GEMINI_API_KEY` in Vercel Environment Variables.
4. Deploy.

---

## Tell Us How You Think

### 1. How did you model employees, brands, processes, pods, and their relationships?
The PostgreSQL schema separates organizational grouping, client requirements, and staffing allocations into normalized tables:
- **`pods` & `employees`**: Each employee belongs to one operational `pod` (`employees.pod_id`) and carries their preferred `weekly_off_day` (`0=Sun..6=Sat`) and `is_active` flag. Each pod references its `lead_employee_id` in `employees`.
- **`brands`, `processes`, & `brand_processes`**: A brand's operational requirements live on the `brand_processes` join table (`working_rule` + `min_staff`), cleanly decoupling *what* a client needs from *who* covers it. This allows Customer Support on a brand to run `365_days` with `min_staff = 2` while Abandoned Cart Conversions on the exact same brand runs `no_sundays_no_holidays` with `min_staff = 1`.
- **`assignments`**: A many-to-many link `(employee_id, brand_id, process_id)` represents resource allocation. Single-resource brands map all their `brand_processes` to one employee (and one employee can support multiple single-resource brands), while multi-resource brands split or share `(brand_id, process_id)` rows across two or three employees.
- **`rosters`, `roster_entries`, `leaves`, `public_holidays`, & `conflicts`**: Monthly plans store one `roster_entries` row per active employee per date and persist detected `conflicts` tied to `roster_id`, `brand_id`, `process_id`, and `conflict_date`.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?
`generateMonthlyRoster()` in `smart-roster/src/lib/rosterEngine.js` runs in two deterministic passes followed by full validation:
- **Pass 1 (Employee Baseline)**: For every date in the selected month, each active employee is assigned an initial status using hard unavailability first (`leaves`: `planned_leave`, `comp_off`, `sick_leave`, `unavailable`), then their preferred `weekly_off_day`, then `public_holiday` if none of their assigned brand-processes operate on that holiday, otherwise `working`.
- **Pass 2 (Mandatory Coverage Priority)**: If `respectWeeklyOffsAsHard` is off (default), every operating `(brand, process)` slot is checked against `min_staff`. If staffing falls short and an assigned employee is off solely due to their preferred `weekly_off_day` (not an approved leave), they are promoted to `working` and marked `preference_overridden = true`.
- **Validation (`validateRoster`)**: Evaluates every operating `(brand, process, date)` slot across the month (`actual_staff` vs `required_staff`), checks for `leave_conflict` (if a manual edit forces someone to work on an approved leave), `preference_overridden`, and 7+ consecutive working day streaks. A roster is marked `isPublishReady: true` only when `criticalConflicts === 0`.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?
Rather than hardcoding separate logic or database flags, single-resource and multi-resource brands emerge naturally from the `assignments` graph and `brand_processes.min_staff`:
- A **single-resource brand** has all its `brand_processes` linked to one `employee_id` (and in our sample dataset, one specialist like Diya Nair also manages two single-resource brands: `GlowVeda` and `AromaCraft`).
- A **multi-resource brand** either splits processes across different employees (e.g., `VogueThread`: separate specialists for `CS`, `ACC`, and `NDR`) or assigns multiple employees with staggered `weekly_off_day` values to the same process (e.g., `LuminaBeauty` `CS` with 3 specialists and `min_staff = 2`).
- The UI (`BrandRosterView`) derives whether a brand is "Single Dedicated Resource" or "Multi-Employee" dynamically from `assignments`, while the validator enforces `actual_staff >= min_staff` identically for both.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?
When a dedicated employee has an approved leave/comp-off or is marked `unavailable` on an operating day:
1. Their `roster_entries` status for that date becomes `planned_leave` / `comp_off` / `unavailable` (hard constraints are never auto-overridden).
2. `validateRoster()` inspects every `(brand, process)` assigned to that employee, finds `actual_staff = 0 < min_staff`, and creates a `critical` `coverage_gap` conflict for each affected process—and across *every* brand that employee supports (e.g., Diya Nair's Dec 10 leave surfaces 4 critical gaps across both `GlowVeda` and `AromaCraft`).
3. `findBackupCandidates()` scores active unassigned employees, prioritizing **same-pod** colleagues who are available/working and carry fewer assigned brands, attaching top candidates directly to the conflict card for one-click backup assignment.

### 5. How does your system handle conflicting requirements or insufficient staffing?
The system separates **mandatory constraints** (client operating days, `min_staff`, approved leaves) from **soft preferences** (employee `weekly_off_day` and consecutive-day streak comfort):
- If a mandatory client coverage day collides with an employee's preferred weekly off and no teammate can cover, client coverage wins automatically and a `warning` (`preference_overridden`) is logged so the manager can grant a comp-off later.
- If mandatory constraints cannot be met (e.g., approved leave on a single-resource brand, or `min_staff` raised above available assigned staff), the system never silently pretends the roster is valid—it logs `critical` conflicts (`coverage_gap` or `insufficient_staffing`) with exact counts (`0/1`, `1/2`), blocks publishing (`HTTP 409`) until resolved, and offers backup assignment + optional Gemini AI explanations.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?
- **Automated**: Monthly matrix generation, calendar & holiday rule evaluation, mandatory-vs-preference resolution, full cross-brand conflict detection, live `dryRun` impact previews on edits, incremental re-validation after leave/rule changes, and backup candidate ranking. These are deterministic, high-volume checks where human spreadsheet tracking is error-prone.
- **Left under human control**: Approving/logging leaves, editing specific day overrides, confirming backup cross-assignments, adjusting client `min_staff` rules, and final roster publishing. Operational trade-offs (such as pulling a pod lead to cover a client vs. approving an emergency leave or asking a specialist to swap a weekly off) depend on human context that shouldn't be silently mutated behind the manager's back.

### 7. If the company doubled its team and brand count, what would you change about your solution?
With 60+ employees and 40+ brands (~2,000+ monthly `roster_entries` and ~2,500+ coverage checks):
1. **Database & API pagination / bulk upserts**: Replace full-month delete-and-reinsert in `persistRosterEntriesAndConflicts` with transactional Postgres RPCs/upserts and paginate/virtualize the Company-Wide matrix by Pod so initial render stays instant.
2. **Shift-level & time-window modeling**: Introduce explicit shift slots (e.g., Morning/Afternoon/Night) and hourly overlap checks rather than daily status granularity, plus explicit max-brands-per-employee capacity caps in `findBackupCandidates()`.
3. **Incremental dirty-date validation**: On single-day edits, re-evaluate only the affected `(employee, date)` and `(brand, date)` slices on the server instead of re-scanning all 31 days.

### 8. If you had one additional week to work on this, what would you improve first?
1. **Fairness & Comp-Off Auto-Balancing**: Track cumulative weekend/holiday shifts and overridden weekly offs per employee over rolling months, automatically scheduling compensatory offs on low-load days when a multi-resource brand has surplus coverage.
2. **Role-Based Auth & Pod-Lead Approval Workflow**: Wire Supabase Auth with the existing `user_roles` table so Pod Leads can propose pod-level swaps/leave coverage and Operations Managers approve and publish company-wide rosters with an audit log.
3. **Shift-Swapping & Drag-and-Drop Reassignment**: Add drag-and-drop backup coverage directly in the Brand-Wise matrix and automated Slack/email alerts when a published roster changes.
