# CampusConnect School Management ERP — Complete Full-Stack Audit & Production Readiness Assessment Report

**Assessment Date:** November 30, 2026  
**Auditor:** Professional Full-Stack Software Architect & Security Auditor  
**Project Path:** `C:\Users\priya\Downloads\school`  
**Target Environment:** Local Docker Compose / Cloud Production Readiness  
**Stage:** STAGE 1 (Read-Only Inspection, Safe Testing & Gap Analysis)  
**Overall Readiness Verdict:** **NOT PRODUCTION READY (Grade: F / 48%)**

---

## 1. Executive Summary & Assessment Verdict

An exhaustive, non-destructive, full-stack architectural audit, security review, and integration test were conducted across the complete CampusConnect School Management ERP platform.

### System Components Audited
1. **Frontend Client:** React 19.3.1, TypeScript 7.0.2, Tailwind CSS 4.3.5, Vite 8.3.6, React Router 7.18.5, TanStack Query 5.108.0, Nginx 1.25.
2. **FastAPI Backend (`nuvox-backend-api`):** Python 3.11, FastAPI 0.110.0, SQLAlchemy 2.0.28, PyMySQL 1.1.0, Pydantic v2.6.0, Uvicorn 0.28.0 (Port 8000).
3. **Spring Boot Backend (`nuvox-backend-spring`):** Java 21, Spring Boot 3.3.0, Spring Data JPA / Hibernate 6.5.2, Flyway 10.x, HikariCP, JJWT 0.12.5 (Port 8081).
4. **Relational Database (`nuvox-mysql`):** MySQL 8.0 Community Server (Port 3307 host / 3306 container), 63 registered schema tables.
5. **Cache & In-Memory Store (`nuvox-redis`):** Redis 7.0 Alpine (Port 6379).
6. **Container Orchestration:** Docker Compose v3.8, multi-stage builds.

### High-Level Verdict Table

| Metric / Dimension | Current Status | Score | Verdict |
| :--- | :--- | :---: | :--- |
| **Authentication & Core RBAC** | Partially Functional (JWT login & decommissioned roles working) | 75% | Needs Security Hardening |
| **Data Persistence & Database Architecture** | Fragmented (FastAPI uses in-memory store; 51 MySQL tables empty) | 30% | **Critical Blocker** |
| **API Integrity & Endpoint Parity** | Disconnected (FastAPI hardcodes dashboards; Spring Boot uncalled) | 40% | **Critical Blocker** |
| **Role Separation & Permission Enforcement** | Gaps Detected (Teacher can create Invoices, Accountant records Attendance) | 45% | **Critical Blocker** |
| **Frontend Routing & User Interface** | Valid TypeScript compilation; Monolithic bundle (1.51 MB) | 70% | Needs Optimization |
| **Automated Testing & Test Coverage** | 32 Passed, 16 Failed (66.7% pass rate in pytest; 0 frontend tests) | 50% | Needs Test Alignment |
| **Docker & Infrastructure Security** | Plaintext secrets, root containers, missing container healthchecks | 40% | Needs Production Setup |
| **Security & Hardening (CORS, JWT, TLS)** | Permissive CORS (`*` + creds), mismatched JWT secrets, no TLS | 35% | **Critical Blocker** |
| **OVERALL PRODUCTION READINESS** | **48 / 100** | **48%** | **REJECTED FOR PRODUCTION** |

> [!CAUTION]
> **Production Blocker Summary:** CampusConnect cannot be deployed to a production environment in its current state. The primary blocker is a fundamental architectural divergence: FastAPI's `core_erp.py` operates on ephemeral Python in-memory dictionaries that reset on container reboot, while the 51 Flyway JPA tables in MySQL remain completely unpopulated. Furthermore, severe RBAC enforcement gaps allow teachers to generate fee invoices and accountants to record student attendance.

---

## 2. Issue Classification Matrix

| Severity | Count | Primary Impact |
| :--- | :---: | :--- |
| **CRITICAL (P0)** | **4** | Data loss on reboot, privilege escalation, browser CORS failure, cross-backend auth failure |
| **HIGH (P1)** | **5** | Fake dashboard metrics, 16 failing tests, broken Nginx Spring proxy, Hibernate startup collision, plaintext secrets |
| **MEDIUM (P2)** | **5** | Unused Redis memory waste, 1.51 MB bundle size, root user containers, missing healthchecks, open DB ports |
| **LOW (P3)** | **3** | OpenAPI cold-start delay (3.2s), missing frontend unit tests, Spring security fallback password warning |
| **TOTAL ISSUES** | **17** | **Immediate remediation required before production release** |

---

## 3. Phase-by-Phase Audit Findings

### Phase 1: Project Structure & Architecture Audit
- **Project Organization:**
  - `backend/`: FastAPI REST API handling auth, users, campuses, audit logs, and in-memory Phase 2/3 workflows.
  - `backend-spring/`: Java 21 Spring Boot application intended as the enterprise core ERP engine.
  - `frontend/`: React 19 single-page application built with Vite and Tailwind CSS.
  - `tools/`: Migration, DB audit, and verification scripts.
  - `backups/`: Validated SQL dumps and SQLite database backups.
- **Dual-Backend Divergence:**
  - The application currently maintains two distinct, uncoordinated backends.
  - The frontend only targets FastAPI (`/api/v1/`). Spring Boot is completely isolated and unused by the user interface.
  - FastAPI defines database models only for `users`, `roles`, `permissions`, `campuses`, `organizations`, `user_campuses`, `user_roles`, `refresh_tokens`, `audit_logs`, and `invitation_tokens` (12 populated tables).
  - Spring Boot defines JPA entities and Flyway migrations for all remaining 51 school tables (`students`, `staff_members`, `school_classes`, `class_sections`, `assignments`, `invoices`, etc.), but because the frontend never routes to Spring Boot and FastAPI does not write to these tables, all 51 relational tables contain exactly 0 rows.

### Phase 2: Public Website & Frontend Audit
- **TypeScript Health:** Executed `npx.cmd tsc --noEmit` across all 488 routes and components. **Result: 0 type errors.**
- **Routing & Navigation:**
  - Route tree properly directs authenticated users to role dashboards (`/dashboard/super-admin`, `/dashboard/admin`, `/dashboard/teacher`, `/dashboard/student`, `/dashboard/finance`).
  - Decommissioned routes (`/principal/*`, `/parent/*`, `/hr/*`) cleanly redirect to `/login` or respective finance dashboards.
  - Public Navbar displays Login only when unauthenticated, and user profile / logout button when authenticated.
- **Performance & Code Splitting:**
  - `App.tsx` imports all 38 page components statically using top-level `import` statements.
  - No `React.lazy()` or `React.Suspense` boundaries exist.
  - The resulting production bundle in `dist/assets/index-BHHSeDiM.js` is **1,509,930 bytes (1.51 MB uncompressed)**, causing slow initial mobile page loads.

### Phase 3: Backend & API Audit (FastAPI & Spring Boot)
- **FastAPI Endpoint Audit (Live Probing):**
  - `GET /api/v1/health`: 200 OK (10ms response time).
  - `POST /api/v1/auth/login`: 200 OK (121ms - 319ms bcrypt verification).
  - `GET /api/v1/campuses`: 200 OK (5 campuses returned from MySQL).
  - `GET /api/v1/users`: 200 OK (33 users returned from MySQL).
  - `GET /api/v1/audit-logs`: 200 OK (437 audit records from MySQL).
  - `GET /api/v1/core/*` (classes, subjects, timetable, attendance, assignments, invoices): 200 OK, but data originates from ephemeral in-memory Python structures (`ACADEMIC_YEARS`, `CLASSES`, `SUBJECTS`, etc.) rather than MySQL.
  - `GET /api/v1/dashboard/super-admin`: 200 OK, but metrics are hardcoded dictionaries.
- **Spring Boot Endpoint Audit (`http://localhost:8081/core/v1`):**
  - `GET /core/v1/actuator/health`: 200 OK (`{"status": "UP", "components": {"db": {"status": "UP"}}}`).
  - `GET /core/v1/swagger-ui.html`: 200 OK.
  - `GET /core/v1/api-docs`: 200 OK (3,203ms initial compile time, 55ms subsequent).
  - `GET /core/v1/academics/years`: 200 OK, but returns `[]` (empty array).
  - `GET /core/v1/academics/classes`: 200 OK, returns `[]`.
  - `GET /core/v1/students`: 200 OK, returns `[]`.
  - `GET /core/v1/attendance/today`: 500 Internal Server Error (Missing static route / entity mapping).
  - `GET /core/v1/finance/invoices`: 500 Internal Server Error (Missing required query parameter `campusId` handler).

### Phase 4: MySQL Database & Data Integrity Audit
- **Schema & Tables:** 63 total tables created in database `nuvox_erp`.
  - **Populated Tables (12):**
    - `audit_logs`: 437 rows
    - `refresh_tokens`: 314 rows
    - `role_permissions`: 125 rows
    - `permissions`: 36 rows
    - `user_campuses`: 35 rows
    - `user_roles`: 33 rows
    - `users`: 33 rows (32 migrated accounts + 1 audit write user)
    - `roles`: 9 rows
    - `campuses`: 5 rows (4 SQLite migrated + 1 Spring seed)
    - `flyway_schema_history`: 3 rows (v1, v2, v3 applied)
    - `invitation_tokens`: 2 rows
    - `organizations`: 2 rows
  - **Empty Tables (51):** `students`, `staff_members`, `school_classes`, `class_sections`, `academic_subjects`, `assignments`, `assignment_submissions`, `examinations`, `exam_marks`, `fee_structures`, `invoices`, `payments`, `approval_requests`, etc.
- **Foreign Key Integrity:** 0 orphaned records across all populated relational tables.
- **Collation & Connection:** `utf8mb4_unicode_ci`, HikariCP pool configured on Spring Boot; SQLAlchemy connection pool on FastAPI.

### Phase 5: Full-Stack Integration Audit
- **End-to-End Data Flow Flaw:**
  - The application displays functional UI components to the user, but changes made in Coursework, Attendance, or Invoicing are only stored in FastAPI process RAM. If the Docker container restarts, all user-entered academic and financial records vanish.

### Phase 6: Authentication, Authorization & RBAC Audit
- **Password Security:** Passwords hashed with `bcrypt` (12 rounds). Secure against brute force.
- **Refresh Token Security:** Refresh tokens are hashed (SHA256) and tracked in MySQL table `refresh_tokens`. Rotation and revocation are fully functional.
- **Decommissioned Roles:** Logging in with `principal@campusconnect.edu`, `parent@campusconnect.edu`, or `hr@campusconnect.edu` returns HTTP 403 Forbidden with message: *"Access Denied: The role associated with this account (PRINCIPAL, HR, or PARENT) has been permanently decommissioned."*
- **CRITICAL Privilege Escalation Flaws Discovered:**
  1. `POST /api/v1/core/finance/invoices`: Calling this endpoint with a `TEACHER` token returns **HTTP 201 Created** and generates invoice `INV-2026-0002`! Teachers must never have billing or invoicing authority.
  2. `POST /api/v1/core/attendance/bulk`: Calling this endpoint with an `ACCOUNTANT` token returns **HTTP 200 OK** (`{"message": "Daily attendance saved"}`)! Accountants must never have classroom attendance recording privileges.
  3. `POST /api/v1/core/assignments`: Calling this endpoint with a `STUDENT` token returns HTTP 422 (field validation), but inspection reveals it does not restrict submission to teacher roles once fields match.

### Phase 7: Business Logic & Workflow Audit
- **Mock Data Dependency in Dashboards:**
  - `dashboards.py` contains static dictionaries:
    - Super Admin: Total students (2,950), revenue ($4,850,000.00).
    - School Admin: 1,420 students, 115 staff, 96.4% attendance.
    - Accountant: $342,500 collected, $89,400 pending dues.
  - Student Dashboard (`StudentDashboard.tsx`) hardcodes student roll number, house, class rank ("3rd of 42"), and daily class schedule.
- **Separation of Duties:** Compromised due to the missing role enforcement noted in Phase 6.

### Phase 8: Security & Performance Audit
- **CORS Vulnerability:**
  ```python
  app.add_middleware(
      CORSMiddleware,
      allow_origins=["*"],
      allow_credentials=True,
      allow_methods=["*"],
      allow_headers=["*"],
  )
  ```
  `allow_origins=["*"]` combined with `allow_credentials=True` violates RFC 6454 and W3C CORS standards. Modern web browsers reject credentialed requests that return wildcard origins.
- **Secret Key Mismatch:**
  - FastAPI: `<LEGACY_DEV_SECRET_REDACTED>`
  - Spring Boot: `<LOCAL_DEV_HEX_SECRET_REDACTED>`
  Cross-backend token validation is completely impossible.
- **Redis Inefficiency:** Redis is deployed and running healthy, but neither backend issues commands or stores data in Redis. It is completely unused.
- **Public Port Exposure:** MySQL port 3307 and Redis port 6379 are bound to `0.0.0.0` in `docker-compose.yml`, exposing them to unauthorized network access if deployed without host firewalls.

### Phase 9: Automated Testing Audit
- **Pytest Suite (`backend/tests/`):**
  - **Total Tests:** 48
  - **Passed:** 32 (66.7%)
  - **Failed:** 16 (33.3%)
  - **Failure Causes:**
    - 8 failures: Tests assert HTTP 200 for decommissioned roles (`PRINCIPAL`, `PARENT`, `HR`), whereas the backend correctly returns HTTP 403.
    - 1 failure: `test_rbac_master.py` asserts HTTP 201 for parent provisioning, whereas the backend returns HTTP 410 Gone.
    - 4 failures: `test_phase2_core_erp.py` fails due to unseeded SQLite test fixture dependencies.
    - 2 failures: `test_dashboards.py` fails due to decommissioned parent portal expectations.
    - 1 failure: `test_auth.py::test_token_refresh` fails on token payload structure.
- **Spring Boot Tests:** 12 JUnit integration test classes exist, but cannot be run outside Docker due to missing local Java 21 environment variables.
- **Frontend Unit Tests:** 0 tests exist (no Vitest / Jest config). Only Playwright browser automation scripts are present.

### Phase 10: Docker & Deployment Configuration Audit
- **Containers Running as Root:** Both FastAPI and Spring Boot Dockerfiles omit `USER` directives, running as root inside containers.
- **Missing Container Healthchecks:** Only MySQL and Redis define healthchecks in `docker-compose.yml`. Neither backend nor frontend containers have healthchecks.
- **Nginx Spring Proxy Path Bug:** In `frontend/nginx.conf`:
  ```nginx
  location /spring/ {
      proxy_pass http://backend-spring:8081/;
  }
  ```
  Because Spring Boot has `context-path: /core/v1`, any request to `/spring/academics/classes` hits `http://backend-spring:8081/academics/classes`, resulting in 404. It must proxy to `http://backend-spring:8081/core/v1/`.

---

## 4. Prioritized Production Remediation Plan (Stage 2 Blueprint)

To bring CampusConnect to 100% production readiness, the following fixes are required during Stage 2:

### Priority 0: Critical Fixes
1. **Unify Database Persistence (FastAPI or Spring Gateway):**
   - Either: Map FastAPI's `core_erp.py` models to the real MySQL tables so that classes, students, assignments, and invoices persist across restarts.
   - Or: Wire Nginx to correctly proxy all `/api/v1/core/*` calls to Spring Boot (`/core/v1/*`), seed the Spring Boot database with default curriculum records, and ensure both backends share the same JWT secret.
2. **Enforce Role-Based Access Control on Core ERP Endpoints:**
   - Add explicit `@require_roles(["ACCOUNTANT", "ADMIN", "SUPER_ADMIN"])` on invoice generation and fee collection.
   - Add `@require_roles(["TEACHER", "ADMIN", "SUPER_ADMIN"])` on student attendance marking.
   - Restrict assignment creation strictly to teachers and admins.
3. **Correct CORS Configuration:**
   - Replace `allow_origins=["*"]` with explicit allowed origins: `["http://localhost:5173", "http://127.0.0.1:5173", "https://yourdomain.com"]`.
4. **Synchronize JWT Secrets:**
   - Unify the JWT signing key across `backend/.env`, `backend-spring/src/main/resources/application.yml`, and `docker-compose.yml`.

### Priority 1: High Fixes
5. **Replace Mock Dashboard Metrics with Real SQL Queries:**
   - Update `dashboards.py` to calculate student counts, staff counts, pending invoices, and collection rates via `COUNT()` and `SUM()` queries against MySQL.
6. **Update Pytest Test Suite:**
   - Update the 16 failing tests in `backend/tests/` to reflect the permanent decommissioning of `PRINCIPAL`, `PARENT`, and `HR` (assert 403 / 410), ensuring a 100% pass rate.
7. **Fix Spring Boot Hibernate DDL-Auto:**
   - Set `spring.jpa.hibernate.ddl-auto: validate` in `application-prod.yml` to prevent Hibernate from attempting illegal table modifications on startup.
8. **Configure Production Environment & Secrets:**
   - Remove hardcoded passwords from `docker-compose.yml`. Introduce `.env.production` with secure randomly generated secrets.

### Priority 2: Medium & Optimization Fixes
9. **Implement Frontend Code Splitting:**
   - Introduce `React.lazy()` and `<Suspense>` in `App.tsx` to split the monolithic 1.51 MB bundle into on-demand route chunks (<300 KB initial load).
10. **Container Security Hardening:**
    - Add non-root users (`USER appuser`) to Dockerfiles.
    - Add container healthchecks for `backend-api` and `backend-spring`.
    - Bind MySQL (3307) and Redis (6379) to `127.0.0.1` instead of `0.0.0.0`.

---

## 5. Formal Assessment Sign-Off

- **Stage 1 Status:** **COMPLETED**
- **Destructive Modifications Undertaken:** None (Zero code, schema, or record changes).
- **Stage 2 Status:** **PENDING USER APPROVAL**

---
