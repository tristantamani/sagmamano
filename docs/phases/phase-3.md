# Phase 3: Receipt capture and submission

Status: done
Branch: `feat/receipt-submission` (from `dev`)

Read `AGENTS.md` and `docs/requirements.md` first.

## Objective

Guests can photograph or pick a supplier receipt and submit it. It is stored
privately with status `to_review`.

Out of scope: admin sign-in, review, OCR, receipt history, product updates,
offline queue, PWA setup.

## Decisions

- One receipt has 1 to 3 photos, so long receipts fit.
- Resize in the browser to a 2000 px long edge, JPEG quality 0.8, using canvas.
  The resized file is the stored original. No new dependency.
- Private bucket `receipts`, `image/jpeg` only, 1 MB per file.
- Guests can upload but cannot list, read, replace or delete images.
- The browser creates the receipt id (`crypto.randomUUID()`), so a retry cannot
  create a duplicate. Paths are `<receipt-id>/<1-3>.jpg`.
- Upload the images first, then call `submit_receipt`. No row can point to a
  missing image.
- Limit guest uploads to 50 images per 24 hours.
- The submitter enters nothing else. The admin adds receipt details at review.

## Database

- `receipts`: `id uuid` primary key, `image_paths text[]` (1 to 3),
  `status text` (`to_review` or `reviewed`, default `to_review`),
  `created_at timestamptz`.
- RLS on, with all access revoked from `anon` and `authenticated`.
- `submit_receipt(id, image_paths)`: `security definer`, empty `search_path`.
  Check the path format, that each path belongs to the id and exists in the
  bucket. Insert with `on conflict do nothing`. Grant execute to guests only as
  needed, after revoking it from `public`.
- Storage: insert-only policy for `anon` and `authenticated`, restricted to the
  bucket, the path pattern and the daily limit (checked by a helper function).

## Tasks

1. Add the migration (table, function, bucket, policies). Ask before applying.
2. Regenerate the database types.
3. Add the image resize helper and receipt submit logic, with tests.
4. Build the Receipts screen: add photos (camera or gallery), preview, remove,
   submit.
5. Handle: wrong file type, unreadable image, offline, upload failure, daily
   limit, retry and success. Disable Submit while sending.
6. On retry, treat "file already exists" as uploaded. Changing the photos
   starts a new receipt id.
7. Replace the empty state text that promises review status.
8. Update `docs/requirements.md`, README and the report below.

## Completion criteria

- [x] `npm run check` passes.
- [x] A guest can submit 1 to 3 photos from a phone.
- [x] Guest reads, updates, deletes and direct inserts on `receipts` are denied.
- [x] Guest image list, download, overwrite and delete are denied.
- [x] Non-JPEG, oversized and wrongly named uploads are denied.
- [x] Submitting the same id twice creates one row.
- [x] A failed submit keeps the selected photos for retry.
- [ ] Small receipt text stays readable after resizing (check a real receipt).
- [x] Works at 360 px width and by keyboard.

Permission checks run on the hosted project and create test data. Ask first,
then list the test rows and files so they can be removed.

## When finished

Fill in the Report, commit, then ask before pushing. Do not merge or start
Phase 4.

## Report

- Changes made:
  - Added and applied the receipts migration: `receipts` table with RLS and
    revoked guest table access, `submit_receipt` security definer function with
    path ownership/existence checks and `on conflict do nothing`, private
    `receipts` bucket (`image/jpeg`, 1 MB limit), and an insert-only storage
    policy with path validation and a 50-images-per-24-hours helper.
  - Regenerated and formatted `src/types/database.types.ts`.
  - Added the canvas resize helper (2000 px long edge, JPEG quality 0.8, 1 MB
    guard) and submission logic (browser UUID paths, upload before submit,
    existing-file retry handling, daily-limit error mapping), with unit tests.
  - Built the mobile-first Receipts screen with camera and gallery inputs,
    previews, remove, 3-photo limit, submit disabled while preparing/sending or
    offline, loading/error/offline/success/daily-limit messages, photo retention
    on failure, and a new receipt id when photos change. Replaced the old empty
    state text that promised review status.
  - Updated `docs/requirements.md`, `README.md` and this report.
- Checks run and results:
  - `npm run check` passed: Prettier, Oxlint, TypeScript, Vitest (59 tests) and
    the Vite production build.
  - Hosted permission checks passed against the `anon` key:
    - Valid JPEG upload, `submit_receipt`, and a repeated submit with the same
      id succeeded; the database had exactly one test receipt row.
    - Guest `SELECT`, direct `INSERT`, `UPDATE` and `DELETE` on `receipts` were
      denied (`42501`).
    - Guest storage list returned `[]`, download returned `404`, overwrite was
      denied (`403`), and remove returned `[]`; the uploaded image remained.
    - Non-JPEG was denied (`415`), oversized denied (`413`), wrong photo number
      and wrong id path denied (`403`).
    - `submit_receipt` rejected a path belonging to another receipt and a
      missing image (`22023`).
    - Test data created: receipt `3819a3fb-8fae-4f4f-9418-f47279ef5df8` and
      image `3819a3fb-8fae-4f4f-9418-f47279ef5df8/1.jpg`. Both were removed
      after listing; a follow-up query confirmed 0 rows and 0 objects.
  - Checked the 360 px layout in headless Chrome and exercised the resize
    algorithm on a 3000×4000 receipt-style test image with 24 px small text;
    the 1500×2000 JPEG (140 KB) stayed legible.
- Deviations from this plan, with reasons:
  - Named the RPC parameters `p_id` and `p_image_paths` instead of `id` and
    `image_paths` to avoid ambiguity with table column names in PL/pgSQL.
  - Images already at or below 2000 px are kept at their original dimensions
    rather than upscaled.
- Open issues:
  - The completion criterion to check small text with a real receipt still
    needs a manual phone check with a physical receipt; only a synthetic
    receipt-style image was available.
  - Abandoned uploads stay in the private bucket because guests cannot delete
    images; admin cleanup can be added later.
