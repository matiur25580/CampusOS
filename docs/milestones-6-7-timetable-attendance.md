# CampusOS Milestones 6–7 — Timetable and attendance operations

## Milestone 6: Room registry and class timetable
- Institution-scoped academic rooms with campus/department ownership, unique campus room codes, capacity and feature metadata.
- Class sessions linked to an open course offering, a room and an instructor.
- Server-side checks require the room and offering to belong to the same institution, campus and department; room capacity must meet the offering capacity.
- Room and instructor overlap checks reject conflicting scheduled or in-progress sessions.
- Session lifecycle: scheduled → in progress → completed, with cancellation from scheduled/in-progress. Invalid transitions are rejected.
- Paginated room and session reads; optional session start-date filters.
- Timetable permissions and campus/department scope checks are enforced server-side.

## Milestone 7: Attendance register
- Attendance can be recorded only for students with an active enrolled registration in the session's course offering.
- Supported outcomes: present, absent, late and excused; optional short note.
- Attendance is captured only while a class session is in progress. Duplicate students and previously recorded attendance are rejected.
- A session cannot be completed until every enrolled student has an attendance record.
- Attendance records and operations audit events are append-only at the model layer; reads are tenant- and scope-bound.
- Faculty can read the timetable and record attendance within their membership scopes; registrar and authorized administrators manage schedules.

## API surface
- POST/GET /api/v1/institutions/:institutionId/rooms
- POST/GET /api/v1/institutions/:institutionId/class-sessions
- PATCH /api/v1/institutions/:institutionId/class-sessions/:sessionId/status
- GET/POST /api/v1/institutions/:institutionId/class-sessions/:sessionId/attendance
- GET /api/v1/institutions/:institutionId/students/:studentId/attendance

## Boundaries and follow-up work
- This milestone does not implement recurring timetable rules, exam scheduling, gradebooks, transcripts, automated room optimization, calendar-provider synchronization, attendance correction/approval, biometric attendance, or student self-service.
- Conflict checks are application-level checks; high-contention scheduling should be upgraded to a transaction/locking strategy before production use.
- Use synthetic records only until institutional privacy, retention, correction, and legal-basis reviews are complete. These features are not a claim of production readiness or regulatory/accreditation certification.
