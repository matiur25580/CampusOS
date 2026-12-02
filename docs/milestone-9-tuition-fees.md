# Milestone 9 — Tuition & fee management

## Scope
Institution-scoped invoice issuance and financial ledger operations for enrolled students. Currency is explicitly stored per invoice (INR, USD, EUR or GBP); amounts are numeric major currency units and the API does not perform FX conversion.

## API
All routes are under `/api/v1/institutions/:institutionId` and require a bearer access token plus active institution membership.

- `POST /invoices` — issue an invoice for an enrolled student. Request: `studentId`, `invoiceNumber`, `description`, `lines[]` (`code`, `description`, `quantity`, `unitAmount`), `dueAt`, optional `currency`.
- `GET /invoices?page=&limit=&status=&studentId=` — scoped, paginated invoice listing with balance.
- `POST /invoices/:invoiceId/payments` — record a manual payment with amount, method, receipt number and optional external reference. Uses a MongoDB transaction to create an immutable receipt and update invoice balance atomically.
- `GET /invoices/:invoiceId/payments` — scoped payment history.
- `POST /invoices/:invoiceId/waivers` — apply a documented waiver before any payment; amount and reason required.

## Controls
- Institution ID is taken from the authenticated route membership; student and invoice lookups are institution-bound.
- Non-global roles must have both campus and department scopes matching the student's invoice.
- `finance:read` is required to view invoices/receipts; `finance:manage` is required to issue invoices, record payments and apply waivers. Finance officers receive finance management permission; campus administrators receive scoped finance read access.
- Invoice and receipt numbers are unique within an institution.
- Payment receipts and finance audit events are immutable. Waivers are auditable and disallowed after the first payment.
- Partial payments are supported; payment cannot exceed the current balance.
- CI runs MongoDB as a single-node replica set so transaction behavior is exercised by integration tests.

## Explicit exclusions
No payment gateway, card data collection, recurring billing, automated fee-plan generation, tax calculation, refunds, chargebacks, bank reconciliation or student self-service portal is implemented. A manually recorded payment is not proof of settlement with a bank or payment provider. Do not store PAN, CVV, bank credentials or other sensitive payment credentials.
