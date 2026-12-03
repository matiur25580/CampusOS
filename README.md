# CampusOS

**Enterprise University Administration & Student Lifecycle Platform**

CampusOS is a foundation for universities, colleges and multi-campus institutions coordinating admissions, student records, academic programs, course delivery, timetables, examinations, fees, faculty operations and student services.

## Milestone 1 — Enterprise foundation
- npm workspaces with React + TypeScript + Vite frontend and Express + TypeScript API
- MongoDB/Mongoose connection configuration and Zod environment validation
- Helmet, explicit CORS allow-list, bounded JSON parser and centralized API errors
- Versioned API health endpoint and automated API tests
- Dockerfiles, Docker Compose and GitHub Actions CI
- Responsive campus operations dashboard shell with fictional demo data

## Milestone 2 — Identity and institution access
- Secure account registration/login, bcrypt password hashing and validated short-lived access JWTs
- Opaque refresh sessions stored as SHA-256 digests, HttpOnly cookie, rotation, logout and replay-family revocation
- Institution workspaces, role-based memberships and server-derived tenant isolation
- Campus and department directories, institution-bound references and membership scope assignments
- Roles for owners, institution/campus administrators, registrars, admissions, faculty, department managers, finance, student services and auditors
- React authentication and institution workspace management
- Student privacy boundary and default-deny campus/department scope foundations

## Milestone 3 — Student registry and enrollment\n- Institution-scoped student records with unique student numbers and minimal profile fields\n- Campus + department scope enforcement for non-global roles; empty scope is deny-by-default\n- Search, filters, pagination, student detail and validated enrollment-status transitions\n- Append-only audit events for record creation, detail access and enrollment changes\n- No admissions documents, grades, attendance, payments or official integrations\n\n## Milestone 4 — Academic catalog, terms and course sections
- Institution-scoped course catalogue with unique course codes, credits and department ownership.
- Academic terms with validated dates and draft/open/closed/completed lifecycle.
- Course offerings connect courses, terms, campuses and departments with section capacity.

## Milestone 5 — Student course registration and waitlist
- Administrative registration for enrolled students in matching campus/department offerings during an open term registration window.
- Conditional seat allocation prevents capacity overbooking; full sections create waitlist entries.
- Dropping an enrolled registration frees a seat and promotes the oldest waitlisted student.
- Append-only academic audit events and tenant/scope-protected registration history.
- React workspace for courses, terms, sections and registration operations.

## Milestone 6 — Timetable and room scheduling
- Institution-scoped room registry with campus/department ownership, capacity and feature metadata.
- Class sessions linked to course offerings, instructors and rooms; room/instructor time conflicts and capacity mismatches are rejected.
- Validated scheduled/in-progress/completed/cancelled session lifecycle and scoped timetable reads.

## Milestone 7 — Class attendance
- Attendance outcomes (present, absent, late, excused) for students actively enrolled in the session's course offering.
- Attendance recording is limited to in-progress sessions; duplicate entries are rejected and attendance is append-only.
- A class session cannot be completed until every enrolled student has an attendance record.
- Faculty attendance permissions are bounded by their assigned campus/department scopes.

## Milestone 8 — Examination & gradebook management
- Institution-scoped exams linked to course offerings, with exam type, schedule, maximum marks and passing threshold.
- Validated scheduled → in-progress → completed/cancelled lifecycle; completion requires every enrolled student to have a published result.
- Scoped grade entry for enrolled students only; marks are bounded by each exam's maximum and duplicate roster entries are rejected.
- Draft grades can be revised before publication; published results are immutable and visible through the student grade-history endpoint.
- Append-only academic operations audit events record exam scheduling, lifecycle changes and grade entry/publication.
- No GPA calculation, transcript issuance, grade appeals, student self-service authentication or official academic integrations are claimed.

## Milestone 9 — Tuition & fee management
- Institution-scoped fee invoices for currently enrolled students, with line items, due dates, currency and unique invoice numbers.
- Partial and full manual payment recording with immutable receipt numbers and transactionally updated balances.
- Pre-payment fee waivers with required reasons, invoice balance validation and append-only finance audit events.
- Finance read/manage permissions, campus/department scope enforcement, paginated invoice listing and payment history.
- React finance workspace for invoice issuance, payment recording, waiver application and outstanding-balance review.
- No payment gateway, card-data collection, automated fee-plan generation, refunds, chargebacks or bank reconciliation. Read-only student fee visibility was added later in Milestone 15.

## Milestone 10 — Faculty directory & teaching workload
- Active institution faculty memberships are listed with campus/department scopes, teaching section counts and class-session duration summaries.
- Administrators can assign or unassign active scoped faculty members to course offerings.
- Timetable scheduling requires the faculty member assigned to the course offering; reassignment is blocked while scheduled or in-progress sessions exist.
- Faculty directory reads and assignment changes are permission- and scope-controlled; changes are recorded in the academic audit log.
- Workload duration is an operational summary, not payroll or contractual workload.

## Milestone 11 — Student services & support case management
- Institution-scoped support cases linked to existing student records and campus/department ownership.
- General support categories for academic advising, registration, financial support coordination, documentation and campus services; low/normal/high/urgent priority.
- Validated open → in-progress → waiting-on-student → resolved/closed workflow, with resolved-case reopening and terminal closed status.
- Active support-capable staff assignment with campus/department scope checks; paginated and filterable case register.
- Internal case notes and chronological append-only activity events for case creation, assignment, status changes and notes.
- Role-based permissions: student services and designated academic administrators can manage cases; faculty and auditors have read-only access.
- React workspace for case creation, assignment, status management and activity review.
- No student self-service portal, clinical/counselling record, emergency response, SLA automation, external ticketing, notifications or document upload.

## Milestone 12 — Admissions application & enrollment
- Institution-scoped application intake with minimum applicant contact and academic-routing fields, generated application numbers, pagination, filters and escaped search.
- Review lifecycle: submitted → under review → waitlisted / accepted / rejected; accepted applicants may be withdrawn or explicitly enrolled.
- Bounded decision notes and append-only application events preserve submission, review, decision, withdrawal and enrollment history.
- Explicit enrollment creates a minimal pre-enrolled student registry record and links it to the accepted application; institution-unique student numbers prevent duplicate identifiers.
- Admissions permissions and campus/department scope checks protect every read and mutation; institution context is derived from authenticated membership.
- No applicant portal, document upload, identity-document collection, automated scoring or decisions, offer-letter delivery, payment collection or external SIS integration.

## Milestone 13 — Student portal & self-service experience
- Authorized staff can link an existing active CampusOS account to a student registry record; one-to-one account linkage is enforced per institution.
- A dedicated student membership is restricted to the linked campus and department and cannot be assigned through the generic staff membership endpoint.
- Students can view only their own academic profile, current course registrations, timetable, attendance history and published grades.
- Student identity is derived from the authenticated account and tenant membership; no client-supplied student identifier is trusted.
- Portal access and views are appended to the student audit stream; the React workspace is read-only.
- No student-driven course changes, attendance corrections, grade amendments, transcripts, fee payments, notifications, applicant portal or document uploads are included.
## Local development
1. Install Node.js 22+ and Docker (optional).
2. Copy .env.example to .env and set a unique JWT_SECRET.
3. Start MongoDB locally or run docker compose up --build.
4. Run npm install and then npm run dev.

API health: http://localhost:4000/api/v1/health  
Web: http://localhost:5173

## Validation
- npm run typecheck
- npm test
- npm run build

## Privacy and scope boundaries
All dashboard names, counts, courses and activity entries are fictional demo data. Student registry, admissions application workflow, enrollment, academic catalog, course registration, timetable, attendance, examination, published grade metadata, faculty teaching assignments, tuition invoice/payment ledger records and student support case workflows are implemented with tenant and campus/department scope checks. Admissions document intake, clinical/counselling records, GPA calculation, official academic document generation/signing, payment gateway integrations and official academic integrations are not implemented. Milestone 19 adds a student-to-Registrar request and tracking workflow for transcripts and enrollment verification; it does not create or deliver the official documents. Guardian access is limited to institution-verified, explicitly linked student records and a read-only academic progress view. The privacy policy endpoint documents safeguards for later student-record routes; it is not a substitute for those controls. Use synthetic student records only until institutional privacy, retention, access logging and legal-basis reviews are complete. Do not enter real applicant, faculty or payment information.

Email invitations, owner transfer, SSO, MFA, official academic integrations, accreditation, government integration and real payment processing are not implemented. No autonomous admission decisions are claimed. This is not an accreditation certification or a claim of production readiness.


### Milestone 14 — Student self-service course registration

Students can browse eligible course sections, register within published term windows, join capacity-controlled waitlists, and drop their own registrations before the term starts. Registration and waitlist promotion are audited; access is restricted to the authenticated student's institution, campus, and department. See [Milestone 14 documentation](docs/milestone-14-student-course-registration.md).


### Milestone 15 — Student finance self-service & fee transparency

Students can view their own institution-issued invoices, line-item fee breakdowns, issue and due dates, waivers, paid amounts, outstanding balances and recorded payment receipts from the student portal. The API derives the student from the authenticated student membership and linked record; no client-supplied student or invoice identifier is trusted. Finance views are recorded in the append-only student audit stream. This milestone is read-only: it does not accept payments, alter invoices, issue refunds or verify external bank settlement. See [Milestone 15 documentation](docs/milestone-15-student-finance-self-service.md).

### Milestone 16 — Academic operations analytics

Institution-scoped operational dashboards summarize admissions, enrollment, course registration, attendance and published-grade outcomes. Date ranges are bounded, small groups are suppressed, and the dashboard excludes student-identifying details and finance records. See [Milestone 16 documentation](docs/milestone-16-academic-operations-analytics.md).

### Milestone 17 — Student grade appeal & academic review

Students may submit and track a review request for a published grade; authorized scoped staff can review and record a recommendation or referral. Original published grades remain immutable in this workflow, and student/staff actions are audited. See [Milestone 17 documentation](docs/milestone-17-student-grade-appeals.md).

### Milestone 18 — Parent/guardian read-only student progress portal

Institution staff with student-management permission and the relevant campus/department scope can verify and link an existing CampusOS guardian account to a student. Guardians can view only actively linked students, current course registrations, recent timetable and attendance, and published grades. Link revocation immediately removes access; portal views and relationship lifecycle events are recorded in the append-only student audit stream. Guardian accounts receive no student, finance, support-case, analytics or academic mutation permissions. Institutions remain responsible for verifying legal authority, custody/consent and age-specific policy. No guardian self-registration, invitations, document upload, fee visibility, messaging or grade/attendance changes are included. See [Milestone 18 documentation](docs/milestone-18-guardian-progress-portal.md).

### Milestone 19 — Official academic record requests

Students can request an official transcript or enrollment verification, select a purpose and copy count, track the Registrar decision, and cancel only before review. Authorized Registrars can review, approve/reject and record fulfillment references within campus/department scope. Student and staff actions are audited. CampusOS records workflow metadata only: it does not generate, sign, email or deliver official documents. See [Milestone 19 documentation](docs/milestone-19-academic-record-requests.md).

### Milestone 20 — Official academic credential issuance & verification register

After an M19 request is fulfilled, authorized Registrars can register each issued copy with an institution-unique serial number and a one-time 256-bit verification code. Only a SHA-256 digest is stored. Public verification returns minimal credential type, serial, issue date and active/revoked status without disclosing student identity or academic details. Students can view their own credential register entries; authorized staff can revoke with a reason. CampusOS does not generate, sign, host or deliver documents. See [Milestone 20 documentation](docs/milestone-20-credential-verification.md).

---

## Product brief and intended users
CampusOS supports universities, colleges and multi-campus institutions, including registrars, admissions teams, faculty, department administrators, finance, student services, auditors and students. Its goal is a unified student lifecycle workspace with strict institution and campus/department scope.

## Enterprise capability map
- Institution identity, role membership and campus/department scope controls.
- Student registry, admissions, course catalog, terms, sections and capacity-aware registration.
- Timetable, attendance, exams, grade publication and faculty assignment.
- Tuition invoice/payment ledger and student-support cases.
- Student self-service reads and append-only academic audit events.

## Architecture and quality
React/TypeScript/Vite, Express/TypeScript and MongoDB/Mongoose with tenant-aware APIs and Zod configuration validation. Run `npm run typecheck`, `npm test` and `npm run build`; review CI independently. Use synthetic records during development and validate campus/department scope on every read and mutation.

## Student privacy and operational boundaries
Student records are sensitive. Apply least privilege, access logging, retention controls, correction workflows, secure secrets, HTTPS, backups and independent privacy/security review. Dashboard names, counts and activity must remain fictional. No autonomous admissions decisions, official transcripts, GPA calculation, payment gateway or government/academic integration is implied unless documented as implemented.

## Illustrative dashboard gallery
These 12 vertically arranged panels are **illustrative UI mockups** with fictional student and course data. They are not captured live screens or actual institutional records.

![CampusOS twelve illustrative dashboard screens](docs/assets/dashboard-gallery.svg)

1. **Campus operations overview** — Institution activity, student lifecycle and campus indicators.
2. **Student registry** — Scoped student profiles and enrollment states.
3. **Admissions pipeline** — Application intake, review and decision history.
4. **Academic catalog and terms** — Courses, departments, terms and section capacity.
5. **Course registration and waitlist** — Enrollment seats, waitlist order and registration windows.
6. **Timetable and room scheduling** — Room and instructor conflicts across sessions.
7. **Attendance workspace** — Session attendance with faculty scope.
8. **Examination and gradebook** — Exam schedule, result entry and published grades.
9. **Tuition and fee operations** — Invoices, payment records and finance audit.
10. **Faculty workload directory** — Teaching assignments and scheduled workload.
11. **Student services cases** — Support requests, assignment and case activity.
12. **Student self-service portal** — Own timetable, registration, attendance and published grades.

## Roadmap and production readiness
Existing milestone sections are the source of truth. Future candidates include secure admissions evidence intake, notification delivery, accessibility validation, SIS/LMS adapters, privacy retention automation, observability and disaster-recovery exercises. These are not claimed as delivered. Use synthetic student records until institutional legal/privacy reviews are complete.
