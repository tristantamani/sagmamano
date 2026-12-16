# Confirmed requirements

## Access

- Public by URL, no family accounts. Guests view, search, add, edit, delete products,
  change selling prices, submit receipts and view reviewed receipt history.
- One administrator corrects OCR results and marks receipts Reviewed.
- Capital, quantity and capital per piece change only through reviewed receipts.

## Receipts

- Submission > OCR > To Review > admin correction > Reviewed > product update.
- No approve/reject. Unreviewed receipts never affect calculations.
- Keep original images and receipt history.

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
