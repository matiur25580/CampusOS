# Milestone 15 — Student finance self-service & fee transparency

## Delivered scope
- Students can view up to 50 most recently issued invoices linked to their own student record.
- Invoice details include invoice number, description, itemized fee lines, quantities, unit amounts, subtotal, waivers, total due, paid amount, remaining balance, currency, issue date, due date and ledger status.
- Recorded payment receipts show receipt number, amount, method and received date.
- The portal presents invoice and receipt history in a responsive, read-only workspace.
- Viewing the fee ledger appends a student audit event.

## API
- `GET /api/v1/institutions/:institutionId/student-portal/finance`
- Response is bounded to 50 invoices and 250 receipts across those invoices.

## Security and privacy
- Requires authentication, active institution membership, the dedicated student portal permission and a `student` membership role.
- Student identity is resolved only from the authenticated user’s linked student record; the request accepts no student ID or invoice ID.
- Invoice and payment queries are constrained by both institution and linked student.
- Payment references and internal staff identifiers are not exposed.
- Finance ledger data is read-only from the student portal; every view is appended to the student audit stream.

## Explicit exclusions
- No online payment gateway, card or bank credential collection, payment initiation, invoice mutation, waiver request, refund, chargeback, downloadable tax document, notification or external bank settlement verification.
- A recorded receipt is the institution's ledger record and is not proof of independent settlement by a bank or payment provider.
- Synthetic data only until institutional privacy, retention and financial-record access reviews are complete.
