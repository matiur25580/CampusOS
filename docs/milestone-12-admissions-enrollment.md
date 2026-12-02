# Milestone 12 — Admissions application & enrollment

## Delivered scope
- Institution-scoped application intake with applicant name, email, academic program, campus, department and optional cohort.
- Generated institution-unique application numbers, bounded pagination, status filters and escaped text search.
- Review lifecycle: submitted → under review → waitlisted / accepted / rejected; accepted applicants may be withdrawn or enrolled.
- Decision notes are bounded and stored with the current decision; append-only events preserve submission, review, decision, withdrawal and enrollment history.
- Explicit enrollment creates a minimal pre-enrolled student registry record and links it to the accepted application. Institution-unique student numbers prevent duplicate registry identifiers.
- Admissions permission and campus/department scope enforcement on every read and mutation; server derives institution from authenticated membership.
- No applicant portal, admissions document upload, identity-document collection, automated scoring/decisions, offer-letter delivery, payment collection or external SIS integration.

## API
- `POST /api/v1/institutions/:institutionId/admissions`
- `GET /api/v1/institutions/:institutionId/admissions?page=&limit=&status=&campusId=&departmentId=&search=`
- `GET /api/v1/institutions/:institutionId/admissions/:applicationId`
- `PATCH /api/v1/institutions/:institutionId/admissions/:applicationId/status`
- `POST /api/v1/institutions/:institutionId/admissions/:applicationId/enroll`

## Privacy and operational boundary
Only minimum applicant contact and academic-routing data are captured. Do not enter dates of birth, home addresses, government identifiers, health data, financial credentials or document contents. Use synthetic applicant records until institutional privacy, retention and lawful-basis reviews are complete.
