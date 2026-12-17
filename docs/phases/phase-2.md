# Phase 2: Product management

Status: done
Branch: `feat/product-management` (from `dev`)

Read `AGENTS.md` and `docs/requirements.md` first.

## Objective

Guests can view, search, add, edit and delete product selling prices using the
hosted Supabase database. Product costing fields stay read-only until reviewed
receipts exist.

## Decisions

- Use one typed Supabase client and only the public publishable key in the
  frontend.
- Keep product queries in one module. List only active rows, soft delete with
  `deleted_at`, and guard edits and deletes with the previously loaded
  `updated_at`.
- Enter selling prices in pesos and store integer centavos.
- Use one add/edit form. Capital, quantity, capital per piece and profit per
  piece are read-only and shown as `—` until receipts are reviewed.
- Search the loaded active product list by name.
- Use the Supabase CLI v3 with `--remote` for hosted commands. Ask before any
  command that changes the hosted project.
- Disable new auth signups in `supabase/config.jsonc` while keeping existing
  sign-in available. Do not push auth config without approval.

## Scope

- Product list, search, add, edit and soft delete.
- Peso input and centavo storage.
- Stale-edit conflict prompt.
- Loading, empty, error, offline, validation and success messages.
- Scroll and focus the form when Add or Edit opens, and keep action messages
  visible anywhere in the list.
- Disable the card being deleted and show `Deleting…`.

Out of scope: receipts, OCR, login UI and offline sync.

## Tasks

1. Install and configure the Supabase JS client and CLI, ignore `.env.local`,
   add `.env.example`, and link the hosted project.
2. Add the products migration, apply it, generate and validate the TypeScript
   types, and verify guest read access and denied capital edits and hard
   deletes.
3. Add money helpers, product queries, cost calculations and tests.
4. Build the products screen with search, one add/edit form, delete
   confirmation, read-only cost fields and all UI states.
5. Add tests for calculations, stale edits, soft delete, form focus/scroll and
   pending delete state.
6. Update `AGENTS.md`, README and this phase report.

## Completion criteria

- [x] `npm run check` passes.
- [x] Guests can list, search, add and edit products.
- [x] Prices are entered in pesos and stored as integer centavos.
- [x] Deleting asks for confirmation and sets `deleted_at`; deleted rows are
      hidden.
- [x] Stale edits ask for a refresh instead of overwriting newer data.
- [x] Capital, quantity, capital per piece and profit are read-only.
- [x] Loading, empty, error and offline messages are present.
- [x] No receipts, OCR, login or offline sync added.

## Report

- Changes made:
  - Configured the hosted Supabase project, git-ignored `.env.local`, added
    `.env.example`, applied the products migration and generated matching
    types.
  - Added the typed Supabase client, peso/centavo helpers, product queries with
    `updated_at` conflict checks and soft delete, and cost calculation helpers.
  - Built the mobile-first products screen with search, one add/edit form,
    delete confirmation, read-only capital and profit fields, and loading,
    empty, error and offline states.
  - Added scroll-to-form and name-field focus when Add or Edit opens, fixed
    action/error notices so they stay visible anywhere in the list, and showed
    a disabled `Deleting…` state on the card being deleted.
  - Set `auth.enable_signup` to `false` in `supabase/config.jsonc`; email
    provider stays enabled for existing sign-ins, while SMS and external
    providers remain disabled.
  - Updated `AGENTS.md` to reflect active Supabase use and added this phase
    plan and report.
- Checks run and results:
  - Guest read returned `200`; guest `PATCH` of `capital_centavos` and hard
    `DELETE` were denied by Postgres (`42501`).
  - `npm run check` passed: Prettier, Oxlint, TypeScript, Vitest (30 tests) and
    the Vite production build.
- Deviations from this plan, with reasons:
  - None.
- Open issues:
  - The `auth.enable_signup = false` change in `supabase/config.jsonc` has not
    been pushed to the hosted project. Push it only after approval.
