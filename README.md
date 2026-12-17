# Sagmamano

Mobile-first web app for our family sari-sari store. It keeps product selling
prices and supplier receipts in one place.

Phase 2 covers product pricing: guests can search, add, edit and delete
products. Receipts, OCR, sign-in and offline sync come in later phases.

## Setup

Requires Node.js 22.22.2 or newer.

```sh
npm install
```

Create `.env.local` in the project root with the hosted Supabase project URL
and publishable key:

```sh
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Use only the publishable key. Never use a secret or service-role key in the
frontend. `.env.local` is git-ignored.

Then start the app:

```sh
npm run dev
```

## Supabase

The Supabase CLI is v3. Pass `--remote` for the hosted database, for example:

```sh
npx supabase migration list --remote
npx supabase gen types typescript --remote > src/types/database.types.ts
```

Ask before running commands that change the hosted database.

## Commands

- `npm run dev` starts the development server.
- `npm run check` runs formatting, linting, type checking, tests and the build.
- `npm test` runs the tests.
- `npm run build` creates a production build.
