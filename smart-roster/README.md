# Smart Roster Management App (`smart-roster/`)

Next.js 16 + Supabase + Gemini application for the Smart Roster Management System.
See the root [README.md](../README.md) for full architecture notes, feature overview, and the "Tell Us How You Think" design responses.

## Quick Commands

```bash
# Install dependencies
npm install

# Run deterministic scheduling engine unit tests
npm test

# Run ESLint
npm run lint

# Seed 32-employee, 20-brand sample data (after running supabase/schema.sql & permissions.sql)
npm run seed

# Start local dev server
npm run dev

# Build for production
npm run build
```

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-supabase-secret-key
GEMINI_API_KEY=your-gemini-api-key
```
