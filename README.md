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

## Local development
1. Install Node.js 22+ and Docker (optional).
2. Copy .env.example to .env and adjust values.
3. Start MongoDB locally or run docker compose up --build.
4. Run npm install and then npm run dev.

API health: http://localhost:4000/api/v1/health  
Web: http://localhost:5173

## Validation
- npm run typecheck
- npm test
- npm run build

## Privacy and scope boundaries
All dashboard names, counts, courses and activity entries are fictional demo data. This milestone does not include authentication, institution membership, tenant/campus isolation, student records, admissions processing, grading, financial transactions or official academic records. Do not enter real student, applicant, faculty or payment information into this foundation preview.

Milestone 2 is planned to introduce identity, institution workspaces, membership, campus/department scopes, least-privilege RBAC and student privacy controls. No accreditation, government integration, real payment processing or autonomous admission decisions are claimed.
