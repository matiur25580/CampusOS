# Milestone 16 — Academic Operations Analytics & KPI Dashboard

## Purpose
Provide institutional leaders and authorized academic operators with a privacy-aware, aggregate view of admissions activity, student headcount, course-section utilization, registration outcomes, attendance outcomes and published grade outcomes.

## Included
- Authenticated, institution-scoped analytics endpoint with validated reporting dates (maximum 366 days).
- Campus and department filtering derived exclusively from the active membership; institution owners and administrators can view institution-wide aggregates.
- Aggregate KPIs for enrolled student headcount, submitted applications, open course sections, registrations, attendance records and published grade outcomes.
- Status/outcome breakdowns for admissions, registrations and attendance plus a published-grade pass rate.
- Minimum group-size threshold of five. Counts and pass rates below the threshold are withheld rather than exposed.
- No student-level names, student numbers, identifiers, individual attendance, marks, financial data or free-text notes are returned.
- Append-only academic operations audit event for analytics access.
- React analytics workspace with a bounded date-range selector and responsive summary panels.

## Access and privacy
The dedicated `analytics:read` permission is assigned to institution owners/administrators, campus administrators, registrars, faculty, department managers and auditors. Non-global roles require explicit campus and department scopes. Student and finance-only roles are excluded. The API does not accept tenant, campus or department identifiers from the client.

The five-record suppression threshold reduces exposure of small groups but is not a complete anonymization guarantee. Institutions must still apply their privacy, retention and disclosure policies before using real student data.

## Metric definitions
- Enrolled students: current student records with enrollment status `enrolled`.
- Applications: applications submitted within the selected window, grouped by current workflow status.
- Open sections: current course offerings with status `open`.
- Registrations: course registration records created in the selected window, grouped by enrolled/waitlisted/dropped status.
- Attendance: recorded attendance outcomes within the selected window.
- Published grades: published grade results within the selected window; pass rate compares marks obtained with the exam's configured passing marks.

Headcount and open-section counts are point-in-time indicators. Other activity metrics use the selected reporting window. Metrics are operational summaries, not official accreditation, institutional research, GPA, degree audit, predictive analytics or performance rankings.

## Validation
Run `npm run typecheck`, `npm test` and `npm run build`. CI must pass before merge. Use synthetic data for development and verify role/scope boundaries with tenant-isolation tests before production use.
