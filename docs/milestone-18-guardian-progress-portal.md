# Milestone 18 — Parent/Guardian Read-only Student Progress Portal

## Outcome
Provide institution-verified parents and guardians with a narrowly scoped, read-only view of the student records they are explicitly linked to. A guardian may be linked to more than one student; a student may have multiple verified guardians.

## Guardian relationship lifecycle
- An authorized institution staff member links an existing active CampusOS account to a student using the account email and a declared relationship (parent, legal guardian, guardian or caregiver).
- The staff member must have `students:manage` and campus/department scope over the student. Institution owners and administrators may act institution-wide.
- The API creates a dedicated guardian membership and an active, institution-scoped guardian-student link. It never trusts a client-supplied institution, guardian user ID or student ownership claim.
- A guardian account cannot be created by this workflow and no password is issued or reset. Accounts with a non-guardian membership in the institution cannot be converted implicitly.
- Authorized staff can revoke an individual link. Revocation immediately removes that student's visibility; the guardian membership is removed when no active links remain.

## Read-only progress
- Linked student identity and academic program/enrollment status.
- Current enrolled and waitlisted course registrations.
- Recent class timetable for enrolled course sections.
- Recent attendance outcomes.
- Published grade results only, with course/exam context.
- Bounded result sets and minimal fields; no individual staff notes or attendance comments.

## Security and privacy
- Guardian routes require an active institution membership with the dedicated `guardian:portal:read` permission and verify an active guardian-student link on every student-detail request.
- The guardian role receives no student registry, academic administration, finance, support-case, analytics, audit-administration or mutation permissions.
- No student ID supplied by the browser is trusted without an active link for the authenticated guardian and institution.
- Link creation and revocation require staff permission and student campus/department scope; relationship verification actor/time are retained.
- Guardian portal views and link lifecycle events append to the existing immutable student audit stream.
- No access to invoices, payment history, support cases, draft grades, grade appeal details, student contact details, identity documents, private notes or account credentials.
- Institutions must verify legal authority, custody/consent requirements and age-specific policy before granting access. The relationship field is an administrative assertion, not legal proof.

## Validation
- API: `npm run typecheck`, `npm test`; workspace: `npm run build`.
- Verify unauthenticated requests are rejected; non-guardian roles cannot access guardian routes; guardians cannot access unlinked or revoked students; cross-institution IDs return not found; revoked links cease access; and guardian routes expose no mutation endpoints.
- Use synthetic records until institutional privacy, retention and legal-basis reviews are complete.

## Explicit exclusions
No self-service guardian registration, invitation/email delivery, OTP, custody-document upload, student consent workflow, payment/fee visibility, support tickets, messaging, notification delivery, grade changes, attendance corrections, transcript issuance or external SIS integration. This milestone does not claim legal compliance or production readiness.
