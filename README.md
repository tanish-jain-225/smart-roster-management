# Smart Roster Management System

A Next.js + Supabase + Gemini operations roster management application designed to plan, generate, validate, and manage monthly schedules across multiple D2C brands, operational processes, and pods.

## Repository Structure

```text
smart-roster-management/
├── README.md
├── .gitignore
└── smart-roster/               # Next.js 16 (App Router) application
    ├── .env.example            # Environment variable template
    ├── package.json
    ├── scripts/
    │   └── seed.mjs            # Node.js seed script (npm run seed)
    ├── supabase/
    │   ├── schema.sql          # 12-table PostgreSQL schema
    │   ├── permissions.sql     # Grants & RLS policies
    │   └── seed.sql            # 32-employee, 20-brand sample dataset
    └── src/
        ├── proxy.js            # Next.js 16 Supabase session proxy
        ├── app/
        │   ├── api/health/     # Live Supabase & env diagnostics
        │   └── page.js         # Initial setup & diagnostics dashboard
        ├── components/
        │   └── SetupStatusPanel.js
        └── utils/
            ├── gemini.js       # Server-side @google/genai client
            └── supabase/       # client.js, server.js, admin.js, proxy.js
```

## Initial Setup

1. **Install dependencies**:
   ```bash
   cd smart-roster
   npm install
   ```

2. **Configure environment variables**:
   Copy `smart-roster/.env.example` to `smart-roster/.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (server-only)
   - `GEMINI_API_KEY` (server-only)

3. **Set up Supabase**:
   Run `smart-roster/supabase/schema.sql`, `smart-roster/supabase/permissions.sql`, and `smart-roster/supabase/seed.sql` in order in the Supabase SQL Editor (or run `npm run seed` after `schema.sql` and `permissions.sql`).

4. **Run locally**:
   ```bash
   cd smart-roster
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to verify all 12 tables and environment integrations via `/api/health`.

## Deployment (Vercel)

When importing this repository into Vercel, set **Root Directory** to `smart-roster` and add the environment variables from `.env.example` in Project Settings.
