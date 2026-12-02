# Milestone 20 — Official Academic Credential Issuance & Verification Register

## Outcome
Provide an auditable institutional register for official transcript and enrollment-verification documents after the associated Milestone 19 request has been marked fulfilled. Each registered copy receives an institution-issued serial number and a high-entropy verification code whose SHA-256 digest alone is stored.

## Registrar workflow
- Register a credential only for an M19 request in `fulfilled` state.
- Register each approved copy separately; copy number must not exceed the requested quantity.
- Supply the institution's serial number; serial numbers are unique within the institution.
- A cryptographically random 256-bit verification code is revealed once. The raw code is not persisted; only its SHA-256 digest is stored.
- List credentials within assigned campus and department scope.
- Revoke an active credential with a mandatory reason. Revocation is terminal.

## Student view
Students see only register entries linked to their own authenticated Student record: serial number, issue date, copy number and active/revoked status. The raw verification code is never re-displayed by the API.

## Public verification
`POST /api/v1/academic-credentials/verify` accepts `verificationCode` in the JSON body, not a URL path. It returns only validity/status, credential type, institutional serial number and issue timestamp. It does not disclose student name/number, marks, courses, department, request purpose or document contents. Unknown codes receive a generic not-found response.

## Authorization and audit
- Issuance/revocation require `academic-credentials:manage`; listing requires `academic-credentials:read`.
- Owner, institution administrator, campus administrator and Registrar roles receive appropriate permissions. Non-global staff are restricted to explicit campus and department scopes.
- Student list access is derived from the authenticated account's linked Student record.
- Unique indexes enforce institution/serial, request/copy and verification-digest uniqueness.
- Issuance and revocation append immutable academic-operations audit events.

## Explicit boundaries
CampusOS stores credential register metadata and verifies the status of a registered record. It does not generate PDFs, create digital signatures, host or deliver documents, email verification codes, validate legal authority, assert accreditation or guarantee document contents. The institution remains responsible for generating, reviewing, signing and delivering documents and securely sharing verification codes. Public verification confirms register status only, not document content or student identity.

## Validation
Run `npm run typecheck`, `npm test` and `npm run build`. Automated tests cover unauthenticated credential routes and verification-code input validation. Institutional integration tests should also cover fulfilled-request eligibility, duplicate serial/copy prevention, tenant/campus/department isolation, student ownership, issuance audit and revocation using synthetic data.
