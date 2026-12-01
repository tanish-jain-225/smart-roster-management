# Smart Roster Management System

Operations roster planning, monthly schedule generation, coverage validation, and conflict detection across D2C brands, operational pods, and client processes.

## Tech Stack

- **Framework**: Next.js 16 (App Router, React 19, Turbopack)
- **Styling**: Tailwind CSS v4 + Lucide Icons
- **Database & Auth**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- **Date Utilities**: `date-fns`

## Initial Setup

1. **Install dependencies**:
   ```bash
   cd smart-roster
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

3. **Set up Supabase database**:
   - If starting from an empty database: run [`supabase/schema.sql`](./supabase/schema.sql), [`supabase/permissions.sql`](./supabase/permissions.sql), and [`supabase/seed.sql`](./supabase/seed.sql) in the Supabase SQL Editor.
   - If the 11 tables already exist and `/api/health` reports `42501` (`permission_denied`): run [`supabase/permissions.sql`](./supabase/permissions.sql) in the Supabase SQL Editor.

4. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to verify the Supabase connection and table readiness via the built-in Setup & Diagnostics panel (`/api/health`).
