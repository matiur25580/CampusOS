# Milestone 14 — Student course registration & self-service enrollment

## Delivered scope
- Student portal can discover currently open course sections limited to the student's institution, campus and department.
- Options are shown only when the related course is active, the term is open, and the registration window is active.
- Students can self-register for a course section; capacity is claimed with a conditional atomic increment to avoid oversubscription.
- Full sections accept waitlist entries. The queue is promoted in registration-time order when an enrolled student drops.
- A student cannot hold multiple active registrations for the same course in one term, including alternate sections.
- Students can drop their own enrolled or waitlisted registration only before the term starts and while the registration window remains open.
- Every create, drop and waitlist-promotion action is appended to the academic audit stream.
- The React student portal displays eligible sections, remaining capacity, current registration state and permitted drop actions.

## API
- `GET /api/v1/institutions/:institutionId/student-portal/registration-options`
- `POST /api/v1/institutions/:institutionId/student-portal/registrations` with `offeringId`
- `DELETE /api/v1/institutions/:institutionId/student-portal/registrations/:registrationId`

## Security and integrity
- All routes require authentication, active institution membership, the dedicated student permission and a student membership role.
- Student identity is derived from the authenticated account's linked student record; no student ID is accepted from the client.
- Offering queries are constrained to the student's campus and department and the requested institution.
- Capacity changes use conditional atomic updates; registrations are unique per institution/student/offering.
- Drop requests are constrained to the authenticated student's own registration and the published drop window.
- Audit events are append-only; no grade, attendance or student profile mutation is exposed.

## Explicit exclusions
- No payment collection, prerequisite/credit-load policy engine, advisor approval, transcript changes, external LMS/SIS integration, notifications or deployment.
- Institutions must configure accurate term windows and section capacities before enabling student self-service registration.
- Synthetic data only until institutional privacy and operational reviews are complete.
