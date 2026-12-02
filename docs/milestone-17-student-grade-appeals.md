# Milestone 17 — Student Grade Appeal & Academic Review Workflow

## Purpose
Give students a controlled way to request a review of a published assessment result and provide authorized academic staff with a traceable review queue.

## Student capabilities
- Submit one formal review request per published grade result, linked to the authenticated student's own existing result.
- Provide a reason (20–2,000 characters); no file uploads or identity-document collection.
- View request status, submission date, exam and grade summary, and the staff response note.
- Withdraw a request only while it remains newly submitted.

## Staff capabilities
- View a paginated institution/campus/department-scoped appeal queue.
- Move a submitted request into review and record a reviewer decision.
- Decisions: no change to the published result, correction recommended, or referral to an examiner.
- A resolution requires a reviewer note and is recorded with reviewer identity and timestamp.

## Security and audit
- Student identity is derived from the authenticated account's linked StudentModel; client-supplied student IDs are never accepted.
- Appeals are tenant-scoped and linked only to published results belonging to the student.
- Staff campus/department scope is derived from active membership; no client-supplied scope IDs are trusted.
- One appeal per published grade result is enforced with a unique database index.
- Student submissions and withdrawals are written to the student audit stream. Staff review and resolution are recorded in the append-only academic operations audit stream.
- Students can withdraw only before review starts. Staff cannot change the original published grade through this workflow.

## Decision semantics
- **No change:** the original published result remains unchanged.
- **Correction recommended:** the review found a potential correction; this records a recommendation only and does not modify the published result.
- **Referred to examiner:** the case requires an additional academic review outside this workflow.
- A correction, if institutionally approved, must follow a separately authorized grade-correction process with its own audit controls. This milestone does not implement grade mutation or grade replacement.

## Boundaries
No appeal fee, evidence/document upload, external examiner integration, automated deadline enforcement, grade mutation, GPA recalculation, transcript issuance, or notifications are included. Institutions must apply their own published appeal timelines and academic policies. Students should not include sensitive personal information in free-text reasons.

## Validation
Run `npm run typecheck`, `npm test`, and `npm run build`. CI must pass before merge. Validate tenant and campus/department isolation with synthetic test data before production use.
