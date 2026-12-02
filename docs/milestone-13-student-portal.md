# Milestone 13 — Student portal & self-service experience

## Delivered scope
- Existing student registry records can be linked to an existing active CampusOS account by an authorized student administrator or registrar.
- Portal provisioning creates a dedicated, restricted `student` institution membership scoped to the linked student's campus and department. The generic membership endpoint cannot assign the student role.
- One student record can be linked to at most one account; an account cannot be linked to multiple student records in the same institution.
- Student accounts can read only their own minimal academic profile, current course registrations, class timetable, attendance history and published grade results.
- The API derives the student identity from the authenticated account and institution membership; it never accepts a client-supplied student ID for self-service reads.
- Student portal access and views are appended to the existing student audit stream.
- React student workspace presents profile, registrations, timetable, attendance summary/history and published results.

## API
- `POST /api/v1/institutions/:institutionId/students/:studentId/portal-access` — authorized staff links an existing active account by email.
- `GET /api/v1/institutions/:institutionId/student-portal/me` — student-only self-service dashboard data.

## Security and privacy boundaries
- Student role permissions are limited to institution identity and `student:portal:read`; it does not inherit staff permissions.
- A student cannot access staff APIs, another student's records, draft grades, or records outside the linked institution.
- The initial portal is read-only. Course registration changes, attendance corrections, grade amendments, transcript issuance, fee payment, support-case creation, notifications, applicant access and document uploads are not included.
- No password is created or reset by the linking workflow. Students must first create an account through the existing account registration process; staff only link the already active account.
- Use synthetic data until institutional privacy, retention, account recovery and legal-basis reviews are complete.