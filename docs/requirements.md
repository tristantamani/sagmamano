# Confirmed requirements

## Access

- Public by URL, no family accounts. Guests view, search, add, edit, delete products,
  change selling prices, submit receipts and view reviewed receipt history.
- One administrator corrects OCR results and marks receipts Reviewed.
- Capital, quantity and capital per piece change only through reviewed receipts.

## Receipts

- Submission > OCR > To Review > admin correction > Reviewed > product update.
- No approve/reject. Unreviewed receipts never affect calculations.
- Guests submit 1 to 3 receipt photos and enter no other fields.
- Resize photos in the browser to a 2000 px long edge as JPEG quality 0.8; the
  resized file is the stored original.
- Store images privately in the `receipts` bucket with status `to_review`.
  Guests cannot list, read, overwrite or delete images.
- Upload images before creating the receipt row. The browser creates the receipt
  id so retries do not create duplicates or rows with missing images.
- Limit guest uploads to 50 images per 24 hours.
- Keep stored original images and receipt history.

## Costing

- Latest reviewed purchase wins. No weighted average, no cost history per product.
- Capital = original line total with VAT, before discounts.
- Flag receipt-level VAT that cannot be attributed reliably.
- Keep quantity text such as 20x3; it counts as 60.
- Capital per piece = capital / quantity.
- Profit per piece = selling price - capital per piece.
- Estimated total profit = selling price * quantity - capital (potential, not earned).
- Selling prices never change automatically. Review shows the unit cost difference.

## Offline and cost

- Offline capture, queue, retry, no duplicates. Keep pending data until confirmed.
- Prefer local OCR; cloud OCR if local is impractical. Target cost: PHP 0.

## To confirm

- Latest purchase ordered by receipt date (recommended).
- Corrections create new revisions; reviewed records are never overwritten.
