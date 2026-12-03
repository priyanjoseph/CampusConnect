<div align="center">
  <img src="frontend/public/campusconnect_logo.png" alt="CampusConnect Logo" width="110" />

  <h1>CampusConnect – Smart School Management ERP</h1>
  <p><strong><em>"Connecting Schools, Empowering Education."</em></strong></p>

  <p>
    <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.11" />
    <img src="https://img.shields.io/badge/Spring_Boot-3.3.0-6DB33F?style=flat-square&logo=springboot&logoColor=white" alt="Spring Boot 3.3" />
    <img src="https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white" alt="Java 21" />
    <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL 8.0" />
    <img src="https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis 7" />
    <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose" />
    <img src="https://img.shields.io/badge/Pytest-53%2F53_Passing-22C55E?style=flat-square&logo=pytest&logoColor=white" alt="Pytest 53/53 Passing" />
    <img src="https://img.shields.io/badge/Repository-Private-1E293B?style=flat-square&logo=github&logoColor=white" alt="Private Repository" />
  </p>
</div>

**CampusConnect** is a containerized, multi-campus school management ERP designed for educational groups managing multiple branches, academic cohorts, fee ledgers, faculty workflows, and governance approvals under strict role-based access control (RBAC). It pairs a **React 19 + TypeScript** single-page application with a **dual-backend architecture**—**FastAPI (Python 3.11)** for high-velocity operational APIs, analytics, and AI endpoints, alongside **Spring Boot 3.3 (Java 21)** for Flyway schema ownership (`60` MySQL 8.0 tables) and enterprise domain services—backed by a shared **MySQL 8.0** database, **Redis 7**, and **Nginx** reverse proxy.

> [!NOTE]
> CampusConnect is currently hosted in a private GitHub repository (`priyanjoseph/CampusConnect`) with production deployment blueprints prepared and verified locally. Core academic, IAM, dashboard, workflow, fee billing, and communication flows persist directly in **MySQL 8.0**, while reporting, AI RAG, and early-warning modules transparently indicate where in-memory/heuristic backing remains prior to full query/vector cutover (see [Implementation Status & Module Matrix](#core-erp-and-enterprise-modules)).

---

## Table of Contents

1. [Why CampusConnect](#why-campusconnect)
2. [Key Features by Role](#key-features-by-role)
3. [Core ERP and Enterprise Modules](#core-erp-and-enterprise-modules)
4. [System Architecture](#system-architecture)
5. [Tech Stack](#tech-stack)
6. [Repository Structure](#repository-structure)
7. [Database Design](#database-design)
8. [Security and Authentication Architecture](#security-and-authentication-architecture)
9. [API Endpoints Overview](#api-endpoints-overview)
10. [Getting Started and Local Development](#getting-started-and-local-development)
11. [Environment Variables](#environment-variables)
12. [Testing and Verification](#testing-and-verification)
13. [Production Deployment Preparation](#production-deployment-preparation)
14. [Documentation Index](#documentation-index)
15. [Screenshots and Demo](#screenshots-and-demo)
16. [Known Limitations and Roadmap](#known-limitations-and-roadmap)
17. [License and Author](#license-and-author)

---

## Why CampusConnect

Educational institutions often struggle with fragmented spreadsheets, disconnected attendance registers, insecure fee reconciliation, and isolated campus databases that prevent leadership from viewing organization-wide operations in real time.

| Operational Challenge | CampusConnect Solution |
| --- | --- |
| **Multi-campus silos** | Campus-scoped authorization (`resolve_campus_context` & `user_campuses`) lets `SUPER_ADMIN` oversee all campuses while isolating `ADMIN` / `SCHOOL_ADMIN`, `TEACHER`, `STUDENT`, and `ACCOUNTANT` operations by campus. |
| **Role sprawl & privilege escalation** | Strict 6-role model (`ACTIVE_ROLES`) with decommissioned roles (`PRINCIPAL`, `HR`, `PARENT`) blocked at login (`403`) and `SCHOOL_ADMIN` blocked from creating or modifying `SUPER_ADMIN` accounts. |
| **Uncontrolled schema drift** | Spring Boot manages `60` relational tables across versioned **Flyway** SQL migrations (`V1`–`V3`), while FastAPI SQLAlchemy models map directly to the shared **MySQL 8.0** `nuvox_erp` schema. |
| **Payment & approval audit gaps** | Idempotent fee payment tracking (`invoices`, `payments`), separation-of-duties workflow rules (`approval_requests`), and immutable `audit_logs` trace sensitive mutations end-to-end. |
| **Deployment inconsistency** | Separate local (`docker-compose.yml`) and hardened production (`docker-compose.production.yml`) topologies isolate MySQL and Redis on an internal Docker network behind Nginx. |

---

## Key Features by Role

CampusConnect enforces role boundaries both on the frontend (`MASTER_NAVIGATION` in [`frontend/src/config/navigation.ts`](frontend/src/config/navigation.ts) & `ProtectedRoute` in [`frontend/src/App.tsx`](frontend/src/App.tsx)) and on the backend (`ACTIVE_ROLES` & `require_roles` in [`backend/app/core/rbac.py`](backend/app/core/rbac.py)).

| Active Role | Dedicated Dashboard | Core Capabilities & Accessible Modules |
| --- | --- | --- |
| **`SUPER_ADMIN`** | `/dashboard/super-admin` | Organization-wide KPIs, Campus Management CRUD (`/campuses`), Institution Users, Faculty & Staff Directory (`/staff`), Admissions (`/admissions`), Student Directory (`/students`), Campus Operations (`/operations`), Approval Center (`/approvals`), BI Reports (`/reports`), Audit Logs (`/audit-logs`), Institution Settings (`/settings`), and AI Hub (`/ai-hub`). |
| **`ADMIN` / `SCHOOL_ADMIN`** | `/dashboard/admin` | Campus-scoped executive dashboard, Institution Users, Admissions, Students, Staff Directory, Academics (`/academics`), Timetable (`/timetable`), Attendance (`/attendance`), Assignments (`/assignments`), Examinations (`/examinations`), Finance (`/finance`), HR & Payroll (`/hr`), Operations (`/operations`), Approvals, Communication (`/communication`), Reports, Settings, and AI Hub. |
| **`TEACHER`** | `/dashboard/teacher` | Daily schedule & teaching KPIs, Academics, Lesson Plans (`/lesson-plans`), Timetable, Attendance marking, Assignments creation & grading, Examination schedules/marks, Student Performance & Early Warning view (`/student-performance`), Approval requests, Communication, and AI Hub. |
| **`STUDENT`** | `/dashboard/student` | Student portal for attendance status, timetable, academic overview, assignment submissions, examination results, Digital Documents Locker (`/documents`), Communication, and AI Hub. |
| **`ACCOUNTANT`** | `/dashboard/finance` | Fee structures, student invoice generation, idempotent fee payment collection (`/finance`), Staff HR & Payroll ledger (`/hr`), financial approvals (`/approvals`), Financial BI Reports (`/reports`), Communication, and AI Hub. |

> [!IMPORTANT]
> **Decommissioned Legacy Roles:** `PRINCIPAL`, `HR`, and `PARENT` are listed in `REMOVED_ROLES` (`backend/app/core/rbac.py`). Authentication for these roles is permanently rejected with HTTP `403`, and legacy frontend paths (`/dashboard/principal`, `/dashboard/hr`, `/dashboard/parent`) redirect automatically (`frontend/src/App.tsx`).

---

## Core ERP and Enterprise Modules

To reflect genuine repository behavior accurately, every module below states its verified persistence layer:

| Module | Frontend Route(s) | Backend Router / Service | Persistence Status | Notes |
| --- | --- | --- | --- | --- |
| **Public Portal & Auth** | `/`, `/login` | `/api/v1/auth` & `/core/v1/auth` | **MySQL 8.0 + Redis 7** | Dual Bearer + `HttpOnly` cookie JWT, `RefreshToken` rotation/revocation, Redis login rate limiting. |
| **IAM, Users & Campuses** | `/campuses`, `/users` | `/api/v1/campuses`, `/api/v1/users` | **MySQL 8.0** | `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_campuses`, `campuses`. |
| **Audit Logging** | `/audit-logs` | `/api/v1/audit-logs` | **MySQL 8.0** | Captures actor, action, entity type/ID, campus scope, IP/user-agent, and timestamps. |
| **Role Dashboards** | `/dashboard/*` | `/api/v1/dashboard` | **MySQL 8.0** | Live SQL aggregations for Super Admin, Admin/School Admin, Teacher, Student, and Accountant. |
| **SIS, Academics & Attendance** | `/students`, `/academics`, `/attendance` | `/api/v1/core` | **MySQL 8.0** (core) / **Partial** (aux) | `school_classes`, `class_sections`, `academic_years`, `academic_subjects`, `students`, `student_attendances` persist in MySQL; secondary admissions/timetable slot prototypes retain fallback lists. |
| **LMS, Assignments & Exams** | `/assignments`, `/examinations` | `/api/v1/core` | **MySQL 8.0** (core) / **Partial** (aux) | `assignments`, `assignment_submissions`, and `examinations` persist in MySQL; exam schedules/marks & digital document sub-views use partial prototype records. |
| **Fee Ledger & Billing** | `/finance`, `/hr` | `/api/v1/core` | **MySQL 8.0** (billing) / **Partial** (HR) | `invoices` and `payments` persist in MySQL with payment idempotency keys; fee structures, payroll salary slips, and operations inventory include prototype sub-resources. |
| **Multi-Stage Approvals** | `/approvals` | `/api/v1/workflows` | **MySQL 8.0** | `approval_requests` table with separation-of-duties checks (`requester_id != reviewer_id`). |
| **Communication Hub** | `/communication` | `/api/v1/communication` | **MySQL 8.0** (messages) / **Partial** (alerts) | `school_announcements` and `direct_messages` persist in MySQL; live alert notifications array (`NOTIFICATIONS`) is currently in-memory. |
| **Advanced BI & Reports** | `/reports` | `/api/v1/reports` | **Partial / In-Memory** | Interactive Recharts views on the frontend; backend report generators currently compute over fallback lists from `core_erp.py` rather than live SQL joins. |
| **AI Assistant (RAG)** | `/ai-hub` | `/api/v1/ai/assistant` | **In-Memory Prototype** *(Schema Ready)* | Uses in-memory `KNOWLEDGE_BASE` chunks + `sanitize_input` prompt-injection guard; Flyway `V3` tables (`ai_documents`, `ai_document_chunks`, `ai_usage_logs`) exist for database vectorization. |
| **AI Early Warning & OCR** | `/ai-hub`, `/student-performance` | `/api/v1/ai` | **In-Memory Prototype** *(Schema Ready)* | Heuristic early-warning risk scores, attendance predictions, and OCR demo endpoints backed by `EARLY_WARNING_RECORDS`; Flyway `V3` schema defines `academic_risk_indicators` & `academic_interventions`. |

---

## System Architecture

CampusConnect uses a **Gateway -> Dual-Backend -> Shared Storage** architecture. In local development and Docker Compose, Nginx serves the built React SPA and proxies `/api/` to **FastAPI** (`:8000`) and `/spring/` to **Spring Boot** (`:8081`). Both APIs verify identical **HMAC JWT** tokens (`SECRET_KEY == JWT_SECRET`) and connect to the same **MySQL 8.0** (`nuvox_erp`) and **Redis 7** instances.

```mermaid
flowchart TD
    User["Browser / Client (React 19 SPA)"] --> Nginx["Nginx Reverse Proxy (:5173 Dev / :80 -> :443 Prod)"]
    Nginx -->|"Static Assets (/)"| SPA["React + Vite Production Bundle"]
    Nginx -->|"/api/v1/*"| FastAPI["FastAPI Service (:8000, Python 3.11)"]
    Nginx -->|"/spring/* & /core/v1/*"| Spring["Spring Boot Service (:8081, Java 21)"]
    FastAPI -->|"SQLAlchemy + PyMySQL"| MySQL["MySQL 8.0 (nuvox_erp, 60 Tables)"]
    Spring -->|"Spring Data JPA + Flyway (V1-V3)"| MySQL
    FastAPI -->|"Login Rate Limiting"| Redis["Redis 7 Alpine"]
    Spring -->|"Cache & Session Support"| Redis
    FastAPI -.->|"Shared HS256/HS384 JWT Secret"| Spring
```

### Architectural Responsibilities

1. **Frontend (`frontend/`)**: React 19 TypeScript application built with Vite 8 and Tailwind CSS 4. Uses `@tanstack/react-query`, lazy-loaded module routes (`React.lazy`), custom toast/theme/auth contexts, and `Recharts` analytics widgets. Communicates via relative `/api/v1` paths in Docker/production so no hardcoded localhost origins enter production builds.
2. **Primary Operational API (`backend/`)**: FastAPI + Uvicorn serving authentication, RBAC guards, multi-campus dashboards, core ERP CRUD, approval workflows, messaging, BI reports, and AI hub endpoints.
3. **Enterprise Core & Schema Owner (`backend-spring/`)**: Spring Boot 3.3.0 with 23 modular domain packages, Spring Security JWT filter, SpringDoc OpenAPI (`/core/v1/swagger-ui.html`), Actuator health checks (`/core/v1/actuator/health`), and Flyway (`V1__init_schema.sql`, `V2__core_school_erp_schema.sql`, `V3__phase3_enterprise_and_ai.sql`).

---

## Tech Stack

| Layer | Technology | Version / Package | Purpose |
| --- | --- | --- | --- |
| **Frontend UI** | React, React DOM | `^19.3.1` | Component architecture & SPA rendering |
| **Language & Build** | TypeScript, Vite | `~7.0.2`, `^8.3.6` | Strict type safety & fast bundling (`tsc -b && vite build`) |
| **Styling & Icons** | Tailwind CSS, Lucide React | `^4.3.5`, `^1.75.0` | Utility-first design system, dark/light theme, iconography |
| **Routing & State** | React Router DOM, TanStack Query | `^7.18.5`, `^5.108.0` | Protected RBAC routing, query caching, async state |
| **Charts** | Recharts | `^3.11.0` | Executive BI and financial visualization (`ReportsCenterPage`) |
| **Backend API 1** | FastAPI, Uvicorn, Pydantic | `>=0.110.0`, `>=0.28.0`, `>=2.6.0` | Operational REST API, Pydantic v2 validation + `email-validator` |
| **ORM & Auth (Python)** | SQLAlchemy, PyMySQL, python-jose, passlib | `>=2.0.28`, `>=1.1.0`, `>=3.3.0`, `>=1.7.4` | MySQL 8.0 persistence, JWT signing, bcrypt password hashing |
| **Backend API 2** | Spring Boot, Java | `3.3.0`, `Java 21` | Enterprise core domain API & Flyway schema management |
| **Java Persistence & Security** | Spring Data JPA, Flyway, JJWT, SpringDoc | `Boot 3.3`, `MySQL`, `0.12.5`, `2.5.0` | Relational mapping, schema migrations, JWT validation, Swagger UI |
| **Database & Cache** | MySQL, Redis | `8.0`, `7-alpine` | Primary relational ERP datastore & rate-limiting/cache store |
| **Containers & Proxy** | Docker Compose, Nginx | Compose v2, Alpine | Multi-container orchestration, TLS/reverse proxy, internal isolation |
| **Testing & QA** | Pytest, pytest-asyncio, Playwright, JUnit | `>=8.0.0`, `>=0.23.5`, Spring Test | API/RBAC unit & integration suites, UI E2E verification |

---

## Repository Structure

```text
CampusConnect/
├── backend/                          # FastAPI backend (Python 3.11)
│   ├── app/
│   │   ├── api/v1/                   # 12 versioned REST routers (auth, core_erp, dashboards, workflows, ai...)
│   │   ├── core/                     # Config, JWT security, RBAC guards, Redis rate limiter, seed bootstrap
│   │   ├── db/                       # SQLAlchemy engine & session management
│   │   ├── models/                   # ORM entities (organization, user/IAM, ERP models)
│   │   └── main.py                   # FastAPI app entrypoint, CORS, exception handling, optional OpenAPI docs
│   ├── tests/                        # 8 Pytest suites (53 tests total)
│   ├── Dockerfile
│   └── requirements.txt
├── backend-spring/                   # Spring Boot backend (Java 21, Maven)
│   ├── src/main/java/com/nuvox/erp/
│   │   └── modules/                  # 23 ERP modules (auth, students, finance, workflow, attendance, etc.)
│   ├── src/main/resources/
│   │   ├── db/migration/             # Flyway V1, V2, V3 MySQL DDL scripts (60 tables)
│   │   ├── application.yml           # Base config
│   │   ├── application-dev.yml       # Dev profile
│   │   └── application-prod.yml      # Hardened prod profile (ddl-auto: validate)
│   ├── src/test/java/com/nuvox/erp/  # 12 JUnit integration test classes
│   ├── Dockerfile
│   └── pom.xml
├── frontend/                         # React 19 + TypeScript + Vite 8 + Nginx SPA
│   ├── public/                       # Static assets including campusconnect_logo.png
│   ├── src/
│   │   ├── components/               # Layouts, Navbar, Sidebar, ProtectedRoute, UI kit
│   │   ├── config/                   # Role navigation config (MASTER_NAVIGATION)
│   │   ├── context/                  # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/                    # Dashboards & 15+ ERP module pages
│   │   ├── services/                 # Axios/fetch API service wrappers
│   │   └── App.tsx                   # Lazy-loaded RBAC routes & redirects
│   ├── Dockerfile
│   ├── nginx.conf                    # Dev proxy configuration
│   ├── nginx.production.conf         # Hardened HTTPS/reverse-proxy configuration
│   └── package.json
├── project-resources/                # Supporting operational, docs, backup, and QA resources
│   ├── nginx/ssl/                    # Production SSL certificate mount point & instructions
│   ├── tools/                        # Database migration, MySQL audit & backup scripts
│   ├── docs/                         # Architecture, API, Database, Security, User & Production guides
│   │   └── presentations/            # Project proposal & expanded feature decks
│   ├── backups/                      # Database dumps, config & SQLite backup snapshots
│   ├── testing/                      # Standalone Playwright & RBAC verification scripts
│   └── local-environment/            # Local Windows dev launcher (run_campusconnect.bat)
├── docker-compose.yml                # Local 5-container development stack
├── docker-compose.production.yml     # Isolated production deployment blueprint
├── .env.example                      # Development environment template (placeholders only)
├── .env.production.example           # Production environment template (strict placeholders)
├── .gitignore                        # Exclusions for local envs, DBs, caches & backups
└── README.md                         # Primary repository documentation
```

---

## Database Design

Spring Boot's **Flyway** migrations define **`60` relational tables** in **MySQL 8.0 (`nuvox_erp`)**, normalized across three sequential migration versions and shared with FastAPI SQLAlchemy models:

- **`V1__init_schema.sql` (`10` tables):** `organizations`, `campuses`, `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_campuses`, `refresh_tokens`, `audit_logs`
- **`V2__core_school_erp_schema.sql` (`40` tables):** `academic_years`, `academic_terms`, `departments`, `school_classes`, `class_sections`, `academic_subjects`, `subject_allocations`, `class_rooms`, `admission_enquiries`, `admission_applications`, `students`, `student_guardians`, `student_medical_records`, `student_disciplinary_records`, `staff_members`, `timetables`, `timetable_slots`, `teacher_substitutions`, `student_attendances`, `staff_attendances`, `leave_applications`, `assignments`, `assignment_submissions`, `learning_materials`, `examinations`, `exam_schedules`, `exam_marks`, `grading_scales`, `fee_structures`, `fee_heads`, `invoices`, `payments`, `payroll_structures`, `salary_slips`, `library_books`, `book_circulations`, `transport_routes`, `transport_vehicles`, `inventory_items`, `clinic_visits`
- **`V3__phase3_enterprise_and_ai.sql` (`10` tables):** `approval_requests`, `school_announcements`, `direct_messages`, `fee_concessions`, `expense_records`, `academic_risk_indicators`, `academic_interventions`, `ai_documents`, `ai_document_chunks`, `ai_usage_logs`

> [!NOTE]
> The database was migrated from an initial SQLite prototype (`nuvox_school.db`) into containerized **MySQL 8.0** (`nuvox_erp`), establishing MySQL as the permanent primary datastore across both backends.

### Core Entity Relationship Diagram

```mermaid
erDiagram
    organizations ||--o{ campuses : "operates"
    campuses ||--o{ users : "scoped via user_campuses"
    users ||--o{ user_roles : "assigned"
    roles ||--o{ user_roles : "granted"
    roles ||--o{ role_permissions : "includes"
    permissions ||--o{ role_permissions : "defines"
    campuses ||--o{ school_classes : "hosts"
    school_classes ||--o{ students : "enrolls"
    students ||--o{ invoices : "billed"
    invoices ||--o{ payments : "settled by"
    school_classes ||--o{ assignments : "assigned"
    assignments ||--o{ assignment_submissions : "receives"
    users ||--o{ approval_requests : "submits / reviews"
    users ||--o{ audit_logs : "audited in"
```

---

## Security and Authentication Architecture

CampusConnect implements defense-in-depth authentication and multi-tenant authorization across both services:

- **Unified Dual-Transport JWT Authentication:** Login endpoints verify bcrypt-hashed passwords, issue short-lived **HS256** access tokens via both JSON Bearer payload and `HttpOnly` cookie (`cc_access_token`), and store SHA-hashed refresh tokens in MySQL (`refresh_tokens`) with rotation and revocation tracking.
- **Cross-Backend Token Compatibility:** FastAPI (`python-jose`) and Spring Boot (`JJWT 0.12.5`) validate tokens signed with the same runtime secret (`SECRET_KEY` / `JWT_SECRET`), enabling single-login access to `/api/v1/*` and `/core/v1/*`.
- **RBAC Hierarchy & Role Matrix Guards:** `require_roles` and `require_permissions` enforce endpoint permissions, `SCHOOL_ADMIN` is blocked from creating or mutating `SUPER_ADMIN` records, and `REMOVED_ROLES` (`PRINCIPAL`, `HR`, `PARENT`) are denied globally.
- **Separation of Duties:** Multi-stage workflows (`approval_requests`) prevent users from approving their own submitted requests.
- **Redis Login Rate Limiting:** Brute-force attempts against authentication routes are throttled using Redis sliding/fixed windows (`RATE_LIMIT_LOGIN_MAX`).
- **Production Isolation:** `docker-compose.production.yml` places MySQL and Redis on `backend-internal` (`internal: true`) with zero published host ports, sets `no-new-privileges:true`, enforces HTTPS-oriented `COOKIE_SECURE=true`, disables `DEV_SEED` and public Swagger docs (`ENABLE_API_DOCS=false`), and switches Spring JPA to `ddl-auto: validate`.

---

## API Endpoints Overview

Detailed request/response contracts are documented in [API_DOCUMENTATION.md](project-resources/docs/API_DOCUMENTATION.md). When docs are enabled locally, FastAPI Swagger UI runs at `/docs` and SpringDoc Swagger UI runs at `/core/v1/swagger-ui.html`.

### FastAPI Service (`/api/v1`)

| Prefix | Domain | Key Capabilities |
| --- | --- | --- |
| `/api/v1/health`, `/api/v1/system/info` | Health & Telemetry | DB/service readiness probes and runtime stack metadata |
| `/api/v1/auth` | Identity & Sessions | Login, `HttpOnly` cookie session, refresh token rotation, logout, `/me` |
| `/api/v1/campuses` | Campus Directory | Multi-campus listing & `SUPER_ADMIN` branch creation/management |
| `/api/v1/users` | User Governance | Role-matrix-checked user CRUD and status toggling |
| `/api/v1/audit-logs` | Compliance | Filterable security and mutation audit trail |
| `/api/v1/dashboard` | Role Dashboards | Role-tailored SQL metrics for all active dashboards |
| `/api/v1/core` | Core School ERP | Academics, classes, students, attendance, LMS assignments, exams, invoices, idempotent payments |
| `/api/v1/workflows` | Approval Engine | Request submission, multi-stage review, separation-of-duties enforcement |
| `/api/v1/communication` | Messaging & Feeds | Campus announcements and authenticated direct messaging |
| `/api/v1/reports` | BI Reports | Academic, attendance, and financial summary feeds for Recharts |
| `/api/v1/ai/assistant` | School RAG Assistant | Guarded Q&A assistant (`sanitize_input` prompt-injection protection) |
| `/api/v1/ai` | AI Intelligence | Early-warning risk detection, intervention tracking, OCR & predictive helpers |

### Spring Boot Service (`/core/v1`, Nginx `/spring/`)

Exposes 23 modular domain packages under `/core/v1/**` (`auth`, `organization`, `campus`, `users`, `academics`, `admissions`, `students`, `teachers`, `timetable`, `attendance`, `assignments`, `examinations`, `finance`, `hr`, `library`, `transport`, `inventory`, `communication`, `workflow`, `reports`, `ai_integration`, `audit`, `parents`), plus Spring Boot Actuator health monitoring at `/core/v1/actuator/health`.

---

## Getting Started and Local Development

### Prerequisites

- **Docker Desktop / Docker Engine** with Compose v2
- **Node.js 20+** and `npm` (for local frontend development)
- **Python 3.11+** (for local FastAPI development and running `pytest`)
- **Java 21 + Maven** *(optional — only needed if building `backend-spring` outside Docker)*

### Option 1: Full-Stack Quick Start via Docker Compose (Recommended)

1. **Clone the repository:**

```bash
git clone https://github.com/priyanjoseph/CampusConnect.git
cd CampusConnect
```

2. **Create a local `.env` file from the template and supply local dev secrets:**

```bash
cp .env.example .env
```

Update `SECRET_KEY`, `MYSQL_ROOT_PASSWORD`, and `MYSQL_PASSWORD` in `.env` with strong local values before starting containers (note that `docker-compose.yml` intentionally fails fast if required credentials are unset).

3. **Build and launch all 5 containers (`mysql`, `redis`, `backend-api`, `backend-spring`, `frontend`):**

```bash
docker compose up -d --build
```

4. **Verify running endpoints:**

| Service | Local URL |
| --- | --- |
| **Frontend Application (Nginx)** | `http://localhost:5173` |
| **FastAPI Health & Swagger Docs** | `http://localhost:8000/api/v1/health` · `http://localhost:8000/docs` |
| **Spring Boot Actuator & Swagger** | `http://localhost:8081/core/v1/actuator/health` · `http://localhost:8081/core/v1/swagger-ui.html` |
| **MySQL 8.0 / Redis 7 (Loopback)** | `127.0.0.1:3307` / `127.0.0.1:6379` |

### Option 2: Running Frontend & FastAPI Locally (Without Full Rebuild)

**Backend (Windows PowerShell):**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

**Backend (macOS / Linux):**

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

---

## Environment Variables

Both `.env.example` (local dev) and `.env.production.example` (production) use safe placeholder values. **Never commit `.env` or `.env.production` to version control.**

| Variable | Description | Example / Placeholder |
| --- | --- | --- |
| `ENVIRONMENT` | Runtime mode (`development` / `production`) | `development` |
| `SECRET_KEY` / `JWT_SECRET` | Shared HMAC signing key (**must match** between FastAPI and Spring Boot) | `<REPLACE_WITH_MIN_48_CHAR_SECRET>` |
| `DATABASE_URL` | FastAPI SQLAlchemy connection URI | `mysql+pymysql://nuvox:<PASSWORD>@mysql:3306/nuvox_erp` |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` | Containerized MySQL 8.0 database and credentials | `nuvox_erp` / `<PASSWORD>` |
| `SPRING_PROFILES_ACTIVE` | Active Spring profile (`dev` or `prod`) | `prod` |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Spring Boot JDBC connection settings | `jdbc:mysql://mysql:3306/nuvox_erp?...` |
| `SPRING_JPA_HIBERNATE_DDL_AUTO` | Hibernate schema validation mode in production | `validate` |
| `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis connection & password (`prod` requires `REDIS_PASSWORD`) | `redis://:<PASSWORD>@redis:6379/0` |
| `CORS_ORIGINS` / `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `https://erp.yourdomain.example` |
| `COOKIE_SECURE` / `COOKIE_SAMESITE` | Auth cookie hardening flags (`true` / `lax` in HTTPS prod) | `true` / `lax` |
| `DEV_SEED` / `ENABLE_API_DOCS` | Bootstrap seeding & public Swagger toggle (both `false` in prod) | `false` |
| `VITE_API_URL` / `VITE_API_BASE_URL` | Frontend API base path (relative `/api/v1` in Docker/prod) | `/api/v1` |

---

## Testing and Verification

Verification status recorded from the **December 2, 2026** pre-deployment & repository audit cycle:

| Suite / Check | Command / Target | Result (Dec 2, 2026) | Scope & Notes |
| --- | --- | --- | --- |
| **Backend API & RBAC Suite** | `pytest backend/tests` | **53 / 53 Passed** | Covers 8 modules: `test_admin_recovery.py`, `test_auth.py`, `test_campuses.py`, `test_dashboards.py`, `test_phase2_core_erp.py`, `test_phase3_advanced.py`, `test_rbac.py`, `test_rbac_master.py`. |
| **Frontend Type Check & Prod Build** | `npx tsc --noEmit` & `npm run build` | **0 Errors** | Verified strict TypeScript compilation and Vite production bundle without hardcoded localhost API URLs. |
| **Playwright UI Auth & Navbar E2E** | `project-resources/testing/test_navbar_visibility.py` | **12 / 12 Passed** | Verified role login flows, single-row navbar behavior, logout reset, and decommissioned role redirects across active roles. |
| **Spring Boot Docker Build** | Docker build (`backend-spring/Dockerfile`) | **BUILD SUCCESS** | `NuVoxApplication` compiled and packaged cleanly with MySQL Connector/J and Flyway. |
| **Spring Boot JUnit Test Suite** | `backend-spring/src/test/java/com/nuvox/erp/` | **Not Run in Latest Cycle** | `12` JUnit integration test classes exist in the repository (`AuthServiceTest`, `FinancePaymentWorkflowTest`, `Phase3EnterpriseIntegrationTest`, etc.) and remain pending CI execution. |
| **Live Multi-Container Audit** | Local Docker Compose verification | **12 / 12 Passed** | Verified MySQL writes, SQL dashboards, Redis rate-limiting/health, bidirectional FastAPI<->Spring JWT, Nginx `/api/` + `/spring/` proxy, and CORS headers. |

> [!TIP]
> Run the FastAPI suite anytime inside your virtual environment:
> ```bash
> pytest backend/tests -v
> ```

---

## Production Deployment Preparation

CampusConnect includes a hardened, **deployment-ready blueprint** (prepared for staging/production cutover without exposing public endpoints prematurely):

- **Orchestration:** [`docker-compose.production.yml`](docker-compose.production.yml) binds only Nginx (`80` and `443`) externally and moves MySQL 8.0 and Redis 7 onto a `backend-internal` (`internal: true`) bridge network.
- **Nginx & TLS:** [`frontend/nginx.production.conf`](frontend/nginx.production.conf) and [`project-resources/nginx/ssl/README.md`](project-resources/nginx/ssl/README.md) define TLS certificate mounting and `/api/` + `/spring/` reverse proxying.
- **Secret Hygiene:** [`PRODUCTION_ENVIRONMENT_SETUP.md`](project-resources/docs/PRODUCTION_ENVIRONMENT_SETUP.md) and [`.env.production.example`](.env.production.example) require rotating every JWT key, database password, and Redis password prior to launch.
- **Runbooks:** Step-by-step operational procedures are documented in [`PRODUCTION_DEPLOYMENT_GUIDE.md`](project-resources/docs/PRODUCTION_DEPLOYMENT_GUIDE.md), [`PRODUCTION_GO_LIVE_CHECKLIST.md`](project-resources/docs/PRODUCTION_GO_LIVE_CHECKLIST.md), [`PRODUCTION_DATABASE_BACKUP_AND_RESTORE.md`](project-resources/docs/PRODUCTION_DATABASE_BACKUP_AND_RESTORE.md), and [`PRODUCTION_ROLLBACK_PLAN.md`](project-resources/docs/PRODUCTION_ROLLBACK_PLAN.md).

---

## Documentation Index

| Document | Focus |
| --- | --- |
| [ARCHITECTURE.md](project-resources/docs/ARCHITECTURE.md) | High-level dual-backend design and service topology |
| [AI_ARCHITECTURE.md](project-resources/docs/AI_ARCHITECTURE.md) | RAG assistant, prompt-injection filtering, and predictive intelligence architecture |
| [API_DOCUMENTATION.md](project-resources/docs/API_DOCUMENTATION.md) | FastAPI and Spring Boot REST endpoint reference |
| [DATABASE_DESIGN.md](project-resources/docs/DATABASE_DESIGN.md) | Entity modeling, Flyway migrations, and MySQL schema reference |
| [SECURITY.md](project-resources/docs/SECURITY.md) | Authentication, JWT lifecycle, RBAC matrix, and threat controls |
| [USER_GUIDE.md](project-resources/docs/USER_GUIDE.md) | End-user workflows by campus role |
| [DEPLOYMENT.md](project-resources/docs/DEPLOYMENT.md) | General container deployment reference |
| [PRODUCTION_DEPLOYMENT_GUIDE.md](project-resources/docs/PRODUCTION_DEPLOYMENT_GUIDE.md) | Hardened production rollout instructions |
| [PRODUCTION_ENVIRONMENT_SETUP.md](project-resources/docs/PRODUCTION_ENVIRONMENT_SETUP.md) | Production secrets and domain checklist |
| [PRODUCTION_SECURITY_CHECKLIST.md](project-resources/docs/PRODUCTION_SECURITY_CHECKLIST.md) | Pre-launch security verification items |
| [PRODUCTION_DATABASE_BACKUP_AND_RESTORE.md](project-resources/docs/PRODUCTION_DATABASE_BACKUP_AND_RESTORE.md) | MySQL `mysqldump` backup and recovery procedures |
| [PRODUCTION_GO_LIVE_CHECKLIST.md](project-resources/docs/PRODUCTION_GO_LIVE_CHECKLIST.md) | Final production cutover sign-off steps |
| [PRODUCTION_ROLLBACK_PLAN.md](project-resources/docs/PRODUCTION_ROLLBACK_PLAN.md) | Incident recovery and container rollback procedures |
| [CAMPUSCONNECT_FINAL_DEPLOYMENT_REPORT.md](project-resources/docs/CAMPUSCONNECT_FINAL_DEPLOYMENT_REPORT.md) | Stage 1–4 remediation and verification report |
| [CAMPUSCONNECT_FINAL_DEPLOYMENT_PREPARATION_REPORT.md](project-resources/docs/CAMPUSCONNECT_FINAL_DEPLOYMENT_PREPARATION_REPORT.md) | Final pre-deployment readiness assessment |

---

## Screenshots and Demo

<div align="center">
  <img src="frontend/public/campusconnect_logo.png" alt="CampusConnect Brand Asset" width="140" />
  <p><em>Brand identity verified from <code>frontend/public/campusconnect_logo.png</code>. Sanitized UI screenshots for multi-role dashboards, Fee Ledger, Approvals, and AI Hub will be attached once published from staging (local audit captures are excluded from Git via <code>.gitignore</code>).</em></p>
</div>

---

## Known Limitations and Roadmap

- **Full MySQL Cutover for Remaining Prototype Modules:** Migrate `/api/v1/reports`, `/api/v1/ai/assistant`, `/api/v1/ai`, communication `NOTIFICATIONS`, and auxiliary `core_erp.py` sub-resources (exam marks/schedules, timetable slots, payroll slips, transport/library/inventory) from in-memory datasets onto live SQL joins and Flyway `V3` AI tables.
- **Spring Boot JUnit Execution in CI:** Run all `12` Spring Boot JUnit integration test classes in a dedicated CI workflow alongside `pytest`, `tsc --noEmit`, and Playwright E2E checks.
- **Production TLS & Public Cutover:** Provision real domain TLS certificates in `project-resources/nginx/ssl/`, populate `.env.production`, and execute [`PRODUCTION_GO_LIVE_CHECKLIST.md`](project-resources/docs/PRODUCTION_GO_LIVE_CHECKLIST.md) against the target host.
- **Form Schema Wiring Cleanup:** Complete integration of `react-hook-form` + `zod` (currently installed in `frontend/package.json`) across remaining multi-field ERP modals alongside existing validation.

---

## License and Author

**Author:** **Priyan Joseph** — [GitHub (`@priyanjoseph`)](https://github.com/priyanjoseph) · [CampusConnect Repository](https://github.com/priyanjoseph/CampusConnect)

**License:** No `LICENSE` file is currently present in this private repository. All rights remain reserved by the repository owner until an explicit open-source or commercial license is added.
