# Milestone 19 — Official Academic Record Requests

## Outcome
Allow an authenticated student to request an official transcript or enrollment verification and track the Registrar's review and fulfillment status. Provide institution staff with a scoped request queue and an auditable workflow.

## Student capabilities
- Submit an official transcript or enrollment-verification request from the existing student portal.
- Select a purpose (further study, employment, personal or other) and 1–5 copies.
- Add an optional short note without entering recipient addresses or sensitive personal information.
- View request history, registrar response, current status and the institution's fulfillment reference.
- Cancel only a newly submitted request before review starts.

## Registrar capabilities
- View a paginated request queue filtered by request type and status.
- Work only within assigned campus and department scopes; owners and institution administrators are institution-wide.
- Transition submitted → under review → approved or rejected.
- Record a bounded reviewer note; rejection requires a reason.
- Mark an approved request fulfilled only after the institution has issued the document through its approved process, recording the external issuance/register reference.

## Lifecycle
- `submitted` → `under_review` → `approved` → `fulfilled`
- `under_review` → `rejected`
- `submitted` → `cancelled` (student only)
- All other transitions are rejected by the API. A request cannot be marked fulfilled before approval.

## Security and audit
- Student identity is derived from the authenticated student membership and linked Student registry record; no client-supplied student ID or tenant ID is trusted.
- Student reads and mutations are constrained to that student's own requests.
- Registrar permissions are separate (`academic-records:read`, `academic-records:manage`) and limited to owner, institution administrator, campus administrator and registrar roles.
- Staff reads and actions are tenant-, campus- and department-scoped.
- Student submission/cancellation is appended to the immutable student audit stream. Registrar review, approval, rejection and fulfillment are appended to the immutable academic operations audit stream.
- Request identity, student, campus, department, type, purpose and copy count are immutable after submission.

## Explicit boundaries
This milestone records the request workflow and issuance reference only. It does not generate PDFs, apply digital signatures, email or physically deliver documents, integrate with external student information systems, collect recipient addresses, charge transcript fees, or automatically certify academic standing. The institution remains responsible for checking holds, identity, fees, legal requirements and official document content before issuance. No actual official transcript or certificate is claimed to be produced by CampusOS.

## Validation
Run `npm run typecheck`, `npm test`, and `npm run build`. CI must pass against the exact pull-request head before merge. Test unauthorized access, student ownership isolation, tenant and campus/department scope isolation, invalid lifecycle transitions, and audit append-only behavior using synthetic data.
