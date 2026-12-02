# CampusOS Milestones 4–5 — Academic Catalog and Course Registration

## Milestone 4: Academic catalog, terms and course sections

- Institution-scoped course catalogue with unique institution course codes, credits, descriptions and department ownership.
- Academic term records with start/end dates and bounded registration windows.
- Term lifecycle supports draft, open, closed and completed states; completion is rejected before the scheduled end date.
- Course offerings connect one course, term, campus and department with a section code, capacity and optional instructor reference.
- Duplicate course codes, term codes and course/term/section combinations are rejected.
- Reads and writes use institution membership plus campus/department scope; clients cannot supply or override the tenant.

API:
- POST/GET /api/v1/institutions/:institutionId/courses
- POST/GET /api/v1/institutions/:institutionId/terms
- PATCH /api/v1/institutions/:institutionId/terms/:termId/status
- POST/GET /api/v1/institutions/:institutionId/course-offerings

## Milestone 5: Student course registration and waitlist

- Registration is allowed only for an enrolled student whose campus and department match the offering.
- Registration requires an open term and a currently active registration window.
- Seat allocation uses a conditional database update to prevent enrollment count exceeding capacity.
- Full sections create a waitlist record; dropping an enrolled registration frees a seat and promotes the oldest waitlisted record.
- Duplicate active registrations are rejected; dropped registrations may be registered again.
- Institution-scoped registration history and paginated academic audit event history are available.

API:
- POST /api/v1/institutions/:institutionId/course-offerings/:offeringId/registrations
- GET /api/v1/institutions/:institutionId/students/:studentId/registrations
- PATCH /api/v1/institutions/:institutionId/registrations/:registrationId/drop
- GET /api/v1/institutions/:institutionId/academic-audit

## Authorization and audit

- Academic write operations require academics:manage; reads require academics:read.
- Existing owner, institution administrator, campus administrator and department manager role permissions are reused.
- Scoped roles must have both matching campus and department scopes; empty scopes deny access.
- Every course, term, offering and registration lifecycle change emits an append-only academic audit event.
- Course registration is administrative workflow only; no student self-service authentication is implemented.

## Boundaries

This milestone does not implement grades, assessments, attendance, timetables, faculty workload, tuition/fees, payments, financial aid, student self-service, LMS/SIS integrations, government reporting, accreditation or academic transcript issuance. Instructor IDs are references to existing user accounts, not proof of faculty appointment. Use synthetic records until institutional privacy, academic policy, records retention and legal reviews are complete. This work is not an accreditation certification or a production-readiness claim.
