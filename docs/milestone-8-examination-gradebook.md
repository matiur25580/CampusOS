# CampusOS Milestone 8 — Examination & Gradebook Management

## Scope
- Schedule institution-scoped quizzes, midterms, finals and practical exams against existing course offerings.
- Store start/end time, maximum marks and passing threshold; validate schedule and mark boundaries.
- Enforce scheduled → in-progress → completed/cancelled exam lifecycle.
- Enter draft marks only for currently enrolled students in the offering's campus and department scope.
- Publish only complete cohort gradebooks; published marks are immutable.
- Provide scoped published grade history for a student.
- Append-only academic operations audit events for exam and gradebook actions.

## API
- POST /api/v1/institutions/:institutionId/exams
- GET /api/v1/institutions/:institutionId/exams
- PATCH /api/v1/institutions/:institutionId/exams/:examId/status
- GET /api/v1/institutions/:institutionId/exams/:examId/results
- POST /api/v1/institutions/:institutionId/exams/:examId/results
- POST /api/v1/institutions/:institutionId/exams/:examId/publish-results
- GET /api/v1/institutions/:institutionId/students/:studentId/grades

## Security and integrity
- Tenant is derived from authenticated institution membership; client-provided institution IDs are never trusted.
- Non-global members require explicit campus and department scope.
- Exam creation and grade writes require dedicated exams:manage / grades:manage permissions.
- Grade writes verify active course registration and current student enrollment within the same tenant and offering scope.
- Marks cannot exceed the exam maximum; duplicate student entries are rejected.
- Every currently enrolled student must have a draft result before publication; published results cannot be edited.
- Exam completion requires a published result for every currently enrolled student.
- Audit events are append-only. No GPA, transcript, appeal, payment, or official academic integration is implemented.

## Validation
- Schema and route tests cover invalid dates, invalid marks, authentication, complete cohort publication, immutable published results, tenant isolation and audit records.
