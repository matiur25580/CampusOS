# CampusOS Milestone 2 — Identity and institution access

Base path: /api/v1. Authenticated APIs require a verified Bearer access token. Refresh tokens are HttpOnly cookies scoped to /api/v1/auth.

## Authentication
- POST /auth/register — name, email, password (12–128 characters).
- POST /auth/login — email and password.
- POST /auth/refresh — rotate refresh token; exact configured Origin required.
- POST /auth/logout — revoke current refresh session.
- POST /auth/logout-all — revoke all sessions for current user.
- GET /auth/me — identity and active institution memberships.

## Institution workspace
- POST /institutions — create institution; creator becomes owner.
- GET /institutions — list active institutions for current user.
- GET /institutions/:institutionId — tenant-scoped institution metadata.
- GET /institutions/:institutionId/members — membership roster.
- POST /institutions/:institutionId/members — add existing account with role and optional campus/department scopes.
- PATCH /institutions/:institutionId/members/:membershipId/suspend — suspend a non-owner membership.
- GET/POST /institutions/:institutionId/campuses — list/create campuses.
- GET/POST /institutions/:institutionId/departments — list/create departments under an institution campus.
- GET /privacy/:institutionId/student-data-policy — current privacy boundary and future safeguards.

## Roles
owner, institution_administrator, campus_administrator, registrar, admissions_officer, faculty, department_manager, finance_officer, student_services, auditor.

## Security
Passwords use bcrypt. Access JWTs validate HS256, issuer, audience, subject and expiry. Refresh tokens are random opaque credentials; only SHA-256 digests are persisted. Rotation is atomic and replay revokes the token family. Cookies are HttpOnly and Secure in production; cookie-authenticated refresh/logout routes require exact trusted Origin. Auth endpoints are rate-limited.

Tenant context is resolved from the authenticated user and institution membership, never a client-supplied role/user ID. Non-member institution access returns 404. Campus and department records are tenant-bound. Member scope assignment validates referenced campus/department ownership. Owner membership cannot be suspended until ownership transfer exists.

Student-record access is not implemented. This milestone creates a privacy boundary and a student-data policy endpoint only. Do not enter real student, applicant, faculty or payment data. Admissions processing, grades, fee transactions, official academic records, SSO, MFA, invitations, owner transfer and external government/accreditation integrations are excluded.
