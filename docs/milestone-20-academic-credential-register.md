# Milestone 20 — Official Academic Credential Issuance & Verification Register

## Outcome
Provide an auditable institutional register for official transcript and enrollment-verification documents after the associated Milestone 19 request has been marked fulfilled. Give each registered copy an institution-issued serial number and a high-entropy verification code whose SHA-256 digest alone is stored.

## Registrar workflow
- Create a credential register entry only for an academic record request in `fulfilled` state.
- Register each approved copy separately; copy number must not exceed the requested copy count.
- Supply the serial number assigned by the institution; serial numbers are unique within the institution.
- The response reveals a cryptographically random 256-bit verification code exactly once. The raw code is not persisted; only its SHA-256 digest is stored.
- List credentials within the Registrar's assigned campus and department scope.
- Revoke an active credential with a mandatory reason. Revocation is terminal; a new issue requires a separately fulfilled request/copy and unique serial.

## Student view
Students can see only credential register entries linked to their own authenticated student record, including serial number, issue date, copy number and active/revoked status. The raw verification code is not re-displayed by the API.

## Public verification
`POST /api/v1/academic-credentials/verify` accepts `verificationCode` in the JSON body, avoiding token disclosure in URL paths and routine access logs. It returns only:
- `valid` and active/revoked/not-found status
- credential type
- institutional serial number
- issue timestamp

It deliberately does not disclose student name, student number, marks, courses, department, document contents, or request purpose. Invalid/unknown codes receive a generic not-found result. The verification code has 256 bits of randomness and is not guessable by practical enumeration.

## Authorization and audit
- Issuance and revocation require `academic-credentials:manage`; listing requires `academic-credentials:read`.
- Owner, institution administrator, campus administrator and Registrar roles receive the appropriate permissions; non-global staff are constrained to explicit campus and department scopes.
- Student list access is derived from the authenticated account's linked Student record.
- Credential identity, request, student, campus, department, type, copy number, serial, token digest, issuer and issue time are immutable.
- Unique indexes enforce institution/serial, request/copy and verification digest uniqueness.
- Issuance and revocation append immutable academic-operations audit events.

## Explicit boundaries
CampusOS stores credential register metadata and verifies the status of a registered record. It does not generate PDFs, create cryptographic digital signatures, host or deliver documents, email verification codes, validate legal authority, assert accreditation, or guarantee the truth of document contents. The institution must generate, review, sign, deliver and securely share verification codes using its approved processes. Public verification confirms register status only, not document content or student identity.

## Validation
Run `npm run typecheck`, `npm test`, and `npm run build`. Tests cover unauthenticated credential routes and public verification code format. Institutional integration testing should additionally cover fulfilled-request eligibility, duplicate serial/copy prevention, tenant/campus/department isolation, student ownership, issuance audit, and revocation status changes using synthetic data.
