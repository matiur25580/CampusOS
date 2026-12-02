# Milestone 10 — Faculty directory and teaching workload

## Scope
Faculty records are represented by active institution memberships whose role is `faculty`; this milestone does not create a second faculty identity store. Administrators can view scoped faculty and assign faculty members to course offerings. Timetable creation now requires the selected instructor to be the active faculty member assigned to that offering.

## API
All endpoints require a bearer access token and active institution membership.
- `GET /api/v1/institutions/:institutionId/faculty?page=&limit=` — paginated active faculty directory, membership campus/department scopes, assigned non-cancelled section count, class-session count and summed session duration.
- `PATCH /api/v1/institutions/:institutionId/course-offerings/:offeringId/instructor` — assign an active, scoped faculty membership to a course offering; pass `{"instructorId":"<user id>"}` or `{"instructorId":null}` to unassign.
- Existing `POST /class-sessions` now accepts only the assigned active faculty member for that course offering.

## Authorization and integrity
- Directory and workload aggregation are institution-bound. Non-global members must have explicit campus and department scopes.
- Faculty assignment requires `academics:manage`; faculty directory reads require `academics:read`.
- A faculty membership must be active and its campus and department scopes must include the offering's campus and department.
- Changing an assignment is blocked while the offering has scheduled or in-progress class sessions, avoiding silent timetable reassignment.
- Assignment changes append an academic audit event.
- Workload hours are calculated from persisted class-session start/end durations. They are not payroll, contractual teaching load or attendance-based hours.

## Explicit exclusions
No HR employee profile, payroll, leave, contracts, faculty appraisal, qualifications verification, research productivity, automated workload balancing or external HR integration is implemented. Membership provisioning and scope changes remain in the institution access workflow.
