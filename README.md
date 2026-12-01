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
All dashboard names, counts, courses and activity entries are fictional demo data. Student records, admissions files, grades, payment transactions and official academic records are not implemented. The privacy policy endpoint documents safeguards for later student-record routes; it is not a substitute for those controls. Do not enter real student, applicant, faculty or payment information into this milestone.

Email invitations, owner transfer, SSO, MFA, official academic integrations, accreditation, government integration and real payment processing are not implemented. No autonomous admission decisions are claimed. This is not an accreditation certification or a claim of production readiness.
