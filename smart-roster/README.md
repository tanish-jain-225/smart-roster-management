# smart-roster

Next.js 16 + Supabase + Gemini application for the Smart Roster Management System. See the root [README.md](../README.md) for architecture notes, sample data assumptions, and answers to the design questions.

## Commands

```bash
npm install
npm test        # scheduling & conflict engine unit tests
npm run lint    # ESLint
npm run seed    # seed sample dataset (run schema.sql & permissions.sql first)
npm run dev     # local dev server
npm run build   # production build
```

## Environment

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-supabase-secret-key
GEMINI_API_KEY=your-gemini-api-key
```
