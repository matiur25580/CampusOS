# Milestone 2 — Identity & Institution Access

## Status and dependency
This plan builds on the Milestone 1 foundation on `main`. It is documentation only; no identity or tenant controls are claimed implemented.

## Outcome
Establish secure user identity, institution workspaces, memberships, campus/department scopes and least-privilege access for student, faculty and administrative records.

## Core models
- User: normalized unique email, display name, status, bcrypt password hash, timestamps.
- Institution: name, normalized unique slug, status and timestamps.
- Membership: user, institution, role, active/invited/suspended status; unique compound index on institution + user.
- Campus/Department assignment: membership-linked scoped grants, not client-selected trust claims.
- RefreshSession: hash-only opaque refresh token, session family, expiry, rotation and revocation metadata.
- Add unique and supporting indexes for membership and scoped access lookups.

## Authentication and session lifecycle
- Registration/login with bcrypt password hashing and generic login failure messages.
- Short-lived signed JWT access tokens; validate signature, issuer, audience, subject and expiry.
- Opaque refresh tokens stored only as hashes; rotate on use, revoke on logout, detect replay of rotated tokens.
- Deliver refresh token only in HttpOnly cookie; Secure in production, explicit SameSite/path/expiry; CSRF/Origin protections for cookie-authenticated writes.
- Endpoints: register, login, refresh, logout-current, logout-all, current-user profile.
- Auth-specific rate limits and log redaction for passwords, cookies, authorization headers and tokens.
- Validate required secrets at startup; never commit real credentials.

## Institution and authorization model
- Organization-scoped routes identify institution/campus but membership and scope are verified server-side.
- Centralize role-to-permission mapping; require explicit permission middleware on every protected route.
- Never trust client-supplied user ID, institution ID, campus ID, role or permissions as authorization context.
- Add campus/department grants for scoped users; student self-service must resolve the student record from authenticated identity.
- Deny cross-institution reads/writes consistently without disclosing resource existence.
- Prevent removal/demotion of the last active institution owner.

## Product-specific privacy boundaries
- Student users may access only their own student profile, enrollment, timetable, results and fee references.
- Faculty access is limited to assigned courses/sections and authorized student records.
- Registrar and department permissions are separated; finance permissions do not imply academic-record editing.
- Sensitive academic record changes require actor attribution and immutable audit history.
- Student data must not be exposed through broad directory/search endpoints.

## API and frontend scope
- Public auth routes: register, login, refresh, logout.
- Authenticated routes: current user, own institution memberships, create/list/view institution, campuses/departments, member administration with role checks.
- Zod validation for request body, params and query; consistent response envelope and safe serializers.
- React session bootstrap, login/register, institution/campus chooser, protected workspace and role-aware navigation.
- Keep tokens out of localStorage; handle expired sessions without refresh loops.

## Implementation sequence
1. Add validated auth configuration, schemas and database indexes.
2. Implement password hashing, JWT signing/verification and refresh rotation/revocation.
3. Implement auth endpoints, rate limits and integration tests.
4. Implement institution membership, campus/department grants, centralized RBAC and scoped query helpers.
5. Implement organization/member administration and ownership safeguards.
6. Implement frontend auth/session flow and protected workspace.
7. Add API docs, security checklist and CI verification.

## Acceptance criteria
- Unique normalized emails and institution slugs enforced by database indexes.
- No plaintext password/refresh token persistence or logging.
- Access JWT signature, issuer, audience and expiry validated.
- Refresh rotation, revocation, replay detection and logout tested.
- Every protected route checks active membership and the required campus/department scope.
- Student self-service cannot access another student's records by changing identifiers.
- Role separation and record-change audit behavior are tested.
- Tests cover unauthenticated access, inactive memberships, permission denial, cross-institution/campus access, refresh replay and last-owner safeguards.
- `npm ci`, typecheck, lint, tests, build and Docker smoke checks pass.

## Out of scope
No payment processing, official accreditation, government integrations, external SSO, MFA, email delivery or autonomous admission decisions are implied. These require separately reviewed integrations.

## Next domain milestone
After identity and institution access: admissions, student registry, programs and academic catalog.
