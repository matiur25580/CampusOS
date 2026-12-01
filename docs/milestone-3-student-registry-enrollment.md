# Milestone 3 — Student Registry & Enrollment Lifecycle

## Delivered
- Institution-scoped student registry with unique institution student numbers.
- Minimal student profile: display name, student number, campus, department, program, optional cohort and enrollment dates. No date of birth, home address, phone, identity document, grades, health, finance or family data is collected.
- Active campus and department validation; department must belong to the selected campus and institution.
- Explicit campus + department scope enforcement for non-owner/non-institution-administrator users. Empty scope means no student records.
- Search, filters, pagination, detail and enrollment-status APIs.
- Validated lifecycle transitions: pre_enrolled → enrolled/withdrawn; enrolled → leave_of_absence/suspended/graduated/withdrawn; leave_of_absence/suspended → enrolled/withdrawn. Graduated and withdrawn are terminal.
- Append-only audit events for record creation, detail access and enrollment-status changes.
- No delete endpoint; no raw student identifiers in API logs.

## API
All routes require bearer authentication and active institution membership.
| Method | Route | Permission |
|---|---|---|
| GET / POST | `/api/v1/institutions/:institutionId/students` | `students:read` / `students:manage` |
| GET | `/api/v1/institutions/:institutionId/students/:studentId` | `students:read` |
| PATCH | `/api/v1/institutions/:institutionId/students/:studentId/enrollment-status` | `students:manage` |
| GET | `/api/v1/institutions/:institutionId/students/:studentId/audit` | `audit:read` |

List query parameters: `page`, `limit`, `search`, `campusId`, `departmentId`, `enrollmentStatus`.

## Privacy and security
- Institution identity is derived from the authenticated user’s persisted membership; client-supplied institution IDs are only route locators and never authorization claims.
- All reads/writes include institution scope. Non-global roles require both a matching campus and department scope.
- A department is verified to belong to the selected campus and institution.
- Student identifiers are unique per institution. Record detail reads and mutations are audited.
- Student profiles intentionally omit high-risk unnecessary fields. Use synthetic data only until institution privacy review, retention schedule, access logging review, and legal basis are established.

## Not included
No admissions application workflow, guardian data, document uploads, attendance, grades, examinations, payments, financial aid, transcripts, official integrations, SSO/MFA, automated decisions or accreditation certification.
