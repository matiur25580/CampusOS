# Milestone 11 — Student Services & Support Case Management

## Scope
Operational student support cases are linked to institution-scoped student records and their campus/department. The workflow supports academic advising, registration, financial support coordination, documentation, campus services and other general requests. It is a staff workflow; it does not add student self-service authentication.

## API
All endpoints require an authenticated active institution membership.
- `GET /api/v1/institutions/:institutionId/support-cases` — paginated case register with optional status, category, priority, student and assignee filters.
- `POST /api/v1/institutions/:institutionId/support-cases` — open a case for an institution student; server generates the case number.
- `GET /api/v1/institutions/:institutionId/support-staff` — list active, scoped support-capable staff.
- `PATCH /api/v1/institutions/:institutionId/support-cases/:caseId/assignment` — assign or unassign an active eligible staff member.
- `PATCH /api/v1/institutions/:institutionId/support-cases/:caseId/status` — validated status transition.
- `POST /api/v1/institutions/:institutionId/support-cases/:caseId/notes` — append an internal activity note.
- `GET /api/v1/institutions/:institutionId/support-cases/:caseId/events` — chronological append-only case activity.

## Workflow and authorization
- Categories: academic advising, registration, financial support, documentation, campus services and other.
- Priorities: low, normal, high and urgent.
- Statuses: open, in progress, waiting on student, resolved and closed. Closed is terminal; resolved cases may be reopened.
- Owner/institution administrators have institution-wide access. Other members require explicit campus and department scopes.
- Support management is granted to student services, registrar, campus/institution administrators and department managers. Faculty and auditors have read-only access.
- Assignees must be active support-capable institution members whose campus and department scopes cover the case.
- Case creation, assignment, status changes and internal notes are recorded as immutable events.

## Data boundaries
Cases reference the existing minimal student record; no duplicate student profile is created. Do not enter medical details, identity-document numbers, passwords, card data or other highly sensitive personal information. No counselling/clinical record, emergency response, case SLA automation, external ticketing integration, email/SMS notifications, student portal, or document upload is implemented.
