# Phase 1: App shell

Status: done
Branch: `feat/product-receipt-navigation` (from `dev`)

Read `AGENTS.md` and `docs/requirements.md` first.

## Objective

A mobile-first skeleton that later phases can build on. No data, backend or auth.

## Decisions

- Routing: React Router (`react-router`, current major). Check its official docs for the
  current API. Use the simplest client-side mode, not the framework mode.
- Styling: plain CSS with custom properties, and CSS Modules per component. No UI library.
- Tests: Testing Library with jsdom.
- Interface language: English.

## Scope

- Routes: `/products`, `/receipts`, and a not-found page. `/` redirects to `/products`.
- Layout: header, main content, navigation. Bottom navigation on phones,
  top navigation on wider screens.
- Shared components: loading, empty and error states.
- Products and Receipts pages show a heading and an empty state only.
- Light theme only.

Out of scope: forms, Supabase, admin sign-in, PWA setup, OCR.

## Tasks

1. Install `react-router`. Install `@testing-library/react`, `@testing-library/dom`,
   `jsdom` as dev dependencies.
2. Set `engines.node` to `>=22.22.2` (required by the new dependencies).
3. Remove the Vite demo content and unused assets. Update the page title.
4. Add base styles: color, spacing and type variables, visible focus styles.
5. Build the layout, navigation and routes. Feature pages go in
   `src/features/products/` and `src/features/receipts/`.
6. Add the loading, empty and error components in `src/components/`,
   and a route-level error fallback.
7. Replace the smoke test with tests for the redirect, navigation and not-found page.
8. Replace the template README with a short one: purpose, setup, commands.
9. Add this to `AGENTS.md` under "Scope and docs":
   "Phase plans are in docs/phases/. When a phase is done, fill in the Report
   section of its plan."

## Completion criteria

- [x] `npm run check` passes.
- [x] Both screens and the not-found page are reachable.
- [x] Works at 360 px width with no horizontal scrolling, and on desktop.
- [x] Navigation works by keyboard and marks the current page.
- [x] Touch targets are at least 44 px.
- [x] No demo content remains.

## When finished

Fill in the Report below, commit, then ask before pushing. Do not merge and do not
start Phase 2.

## Report

- Changes made:
  - Installed `react-router`, Testing Library and `jsdom`; set `engines.node` to
    `>=22.22.2`.
  - Removed the Vite demo page, styles and assets; added a simple store-bag
    favicon and updated the page title and description.
  - Added base light-theme styles with color, spacing, type and radius variables,
    visible focus styles, reduced-motion handling and mobile-first layout rules.
  - Added the app shell with header, main content, bottom navigation on phones,
    top navigation on wider screens, and a skip link.
  - Added routes for `/products`, `/receipts`, the `/` redirect and not-found
    page, with feature pages in `src/features/products/`,
    `src/features/receipts/` and `src/features/not-found/`.
  - Added shared `LoadingState`, `EmptyState` and `ErrorState` components in
    `src/components/`, plus `RouteErrorBoundary` as the route-level fallback.
  - Replaced the smoke test with redirect, navigation/active-link and not-found
    tests.
  - Rewrote the README with purpose, setup and commands, and added the phase
    plan note to `AGENTS.md`.
- Checks run and results:
  - `npm run check` passed: Prettier, Oxlint, TypeScript, Vitest (3 tests) and
    Vite production build.
  - Checked 360 px mobile and 1280 px desktop renders in headless Firefox for
    Products, Receipts and the not-found page; no horizontal overflow observed.
- Deviations from this plan, with reasons:
  - The route-level error fallback uses a React error boundary around the
    layout's `<Outlet />` instead of a router `errorElement`, because declarative
    `BrowserRouter` mode (the simplest client-side mode) does not support
    `errorElement`. It still keeps the shell navigation visible.
  - Replaced the removed Vite favicon with a minimal project favicon so the
    page keeps a valid icon.
- Open issues:
  - None.
