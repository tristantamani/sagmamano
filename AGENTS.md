# Sagmamano

Mobile-first PWA for a family sari-sari store: product pricing and supplier receipts.
Read docs/requirements.md before changing behavior.

## Stack and layout

- React, TypeScript, Vite, Supabase (hosted). Supabase CLI is v3: pass `--remote`
  for hosted database commands and ask before changing it.
- src/features/<name>/ feature code, src/components/ shared UI, src/lib/ logic and clients.

## Commands

- npm run dev
- npm run check (format, lint, types, tests, build). Must pass before a commit.

## Code

- Strict types, no any. Function components and hooks.
- Keep business logic in plain functions, separate from components.
- PascalCase components, camelCase functions, kebab-case folders.
- Money is integer centavos. Handle loading, error and empty states.
- Semantic HTML, labelled inputs, mobile first.
- No new dependency without a clear reason.

## Testing

- Test calculations, permissions and sync logic. Add a test with each bug fix.

## Security

- Never put service-role keys or secrets in the frontend or in Git.
- Permissions are enforced by the database (RLS, functions), not by the UI.
- Schema changes go through migration files.

## Git

- main is stable, dev is for integration. Branch from dev.
- Branches: feat/..., fix/..., chore/..., docs/... Commit messages: Conventional Commits.
- You may branch and commit your own changes.
- Ask before push, merge, pull, or any change to shared remote services.

## Commits

- Make atomic commits: one logical change each, and each passes `npm run check`.
- Keep tests with the code they test, and package.json with its lockfile.
- Do not mix formatting or refactoring with behavior changes.
- Use Conventional Commits: `type(optional-scope): subject`.
- The subject completes "If applied, this commit will ..."
- Use the imperative mood, lowercase, with no final period.
- Aim for 50 characters in the whole first line; never exceed 72.
- For non-trivial changes, add a body wrapped at 72 characters that explains
  what changed and why.
- Commit each finished step as you go, not everything at the end.

## Scope and docs

- Do only the requested task. No POS, sales tracking or inventory.
- Work one roadmap phase at a time. Update docs/ when a rule or design changes.
- Phase plans are in docs/phases/. When a phase is done, fill in the Report
  section of its plan.
