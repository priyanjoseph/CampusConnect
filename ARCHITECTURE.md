# NUVOX – Smart School Management ERP
## Technical Architecture Specification

---

### 1. Executive Summary & System Vision
NUVOX is an advanced enterprise-grade, AI-powered, multi-campus school management platform designed to unify academic management, daily school operations, financial administration, human resources, parent-teacher collaboration, and predictive intelligence across multiple school branches under a single centralized organization.

---

### 2. High-Level System Architecture

```
                       +---------------------------------------+
                       |           End-User Clients            |
                       |  (Desktop Web, Mobile Responsive UI)  |
                       +-------------------+-------------------+
                                           | HTTPS / WSS
                                           v
                       +---------------------------------------+
                       |           AWS CloudFront CDN          |
                       +-------------------+-------------------+
                                           |
                                           v
                       +---------------------------------------+
                       |      Application Load Balancer (ALB)  |
                       +---------+-------------------+---------+
                                 |                   |
            +--------------------+                   +--------------------+
            | /api/v1/* (AI, Analytics, REST)         | /core/v1/* (Enterprise Core)
            v                                         v
+-------------------------------+         +-------------------------------+
|     Python FastAPI Service    |         |    Java 21 / Spring Boot      |
|  - Auth & RBAC Token Service  |         |  - Enterprise Ledger Core     |
|  - Multi-Campus REST API      |         |  - Heavy Batch Jobs           |
|  - AI Early Warning Engine    |         |  - Spring Security / JPA      |
|  - Document Intelligence RAG  |         |  - Distributed Event Handling |
+---------------+---------------+         +---------------+---------------+
                |                                         |
                +--------------------+--------------------+
                                     |
                                     v
                       +-----------------------------+
                       |  Distributed Cache / Queue  |
                       |      Redis 7 (ElastiCache)  |
                       +--------------+--------------+
                                      |
                                      v
                       +-----------------------------+
                       | Primary Relational Database |
                       |    Amazon RDS Multi-AZ      |
                       |         MySQL 8.0           |
                       +-----------------------------+
```

---

### 3. Multi-Campus & Multi-Tenancy Architecture

NUVOX uses a **shared-database, discriminator-column tenancy model** with cryptographic context scoping:

1. **Organization Layer (`organizations`)**: The legal institutional entity (e.g., *St. Xavier Group of Institutions*).
2. **Campus Layer (`campuses`)**: Physical school branches located in different cities or zones (e.g., *Downtown Campus*, *Northfield Campus*, *West River Campus*).
3. **Campus Context Resolver**:
   - Every authenticated request carries an active campus context via the `X-Campus-Id` HTTP header.
   - The backend validates whether the authenticated user holds valid membership in that campus via the `user_campuses` relationship.
   - Super Admins hold global override permissions across all campuses.
   - School Admins, Teachers, Parents, and Accountants are strictly confined to their permitted campus IDs.

---

### 4. Stakeholder Roles & Permission Matrix

The platform serves five core stakeholder personas. In compliance with architectural requirement #5, **there is NO standalone Student Dashboard**. All student-centric learning records, schedules, attendance, and grades are embedded directly inside the **Parent Portal** via the **Child Learning View**.

| Permission Code | Super Admin | School Admin | Teacher | Parent (Child View) | Accountant / HR |
|---|:---:|:---:|:---:|:---:|:---:|
| `org:manage` | **Yes** | No | No | No | No |
| `campus:manage` | **Yes** | No | No | No | No |
| `users:admin` | **Yes** | **Yes** (Campus) | No | No | No |
| `audit:read` | **Yes** | **Yes** (Campus) | No | No | No |
| `admissions:manage`| **Yes** | **Yes** | No | No | No |
| `student:manage` | **Yes** | **Yes** | Partial | No | No |
| `staff:manage` | **Yes** | **Yes** | No | No | Partial |
| `academic:manage` | **Yes** | **Yes** | Partial | No | No |
| `timetable:manage`| **Yes** | **Yes** | View-Only | No | No |
| `attendance:mark` | **Yes** | **Yes** | **Yes** | No | No |
| `attendance:view` | **Yes** | **Yes** | **Yes** | **Yes** (Child Only) | **Yes** (Staff) |
| `grades:enter` | **Yes** | **Yes** | **Yes** | No | No |
| `grades:view` | **Yes** | **Yes** | **Yes** | **Yes** (Child Only) | No |
| `finance:manage` | **Yes** | Read-Only | No | No | **Yes** |
| `finance:pay` | No | No | No | **Yes** (Child Fees) | **Yes** (Manual Collect) |
| `payroll:manage` | **Yes** | Read-Only | No | No | **Yes** |
| `operations:manage`| **Yes** | **Yes** | No | No | **Yes** (Assets) |
| `child:learning_view` | No | No | No | **Yes** | No |

---

### 5. Phase 2 Core ERP Subsystems Architecture

#### 1. Admissions & SIS Subsystem (`admissions`, `students`)
- **Lifecycle Engine**: State transitions from `NEW` enquiry to `SUBMITTED` -> `UNDER_REVIEW` -> `DOCUMENTS_VERIFIED` -> `APPROVED` -> `ENROLLED`.
- **Automatic Numbering**: Generates standardized IDs:
  - Applications: `APP-YYYY-XXXX`
  - Students: `ADM-YYYY-XXXX`
- **Student 360 Aggregate**:
  - Relational mapping between Student, Guardians, Emergency Contacts, Medical Health records, Disciplinary history, Attendance logs, and Invoice ledgers.

#### 2. Academic Architecture Subsystem (`academics`)
- Hierarchical domain model:
  `Organization` -> `Campus` -> `AcademicYear` -> `SchoolClass` -> `ClassSection` -> `AcademicSubject` -> `SubjectAllocation`.
- Configurable credits, grade levels, classroom capacities, and weekly period quotas.

#### 3. Intelligent Timetable Constraint Solver (`timetable`)
- **Constraint Satisfaction Model**:
  - **Variable**: Timetable Slot `(dayOfWeek, periodNumber, roomNumber)`.
  - **Domain**: Available Subject Allocations and Teachers.
  - **Hard Constraints**:
    1. $\forall s_1, s_2$: $s_1.teacherId = s_2.teacherId \land s_1.time = s_2.time \implies s_1 = s_2$ (No Teacher Double Booking).
    2. $\forall s_1, s_2$: $s_1.sectionId = s_2.sectionId \land s_1.time = s_2.time \implies s_1 = s_2$ (No Section Double Booking).
    3. $\forall s_1, s_2$: $s_1.roomNumber = s_2.roomNumber \land s_1.time = s_2.time \implies s_1 = s_2$ (No Room Double Booking).
- Real-time clash detection API (`/api/v1/core/timetable/check-clash`) verifies constraint satisfaction before persistence.

#### 4. Attendance & Leave Workflow Subsystem (`attendance`)
- Daily classroom register with bulk recording capabilities.
- Statuses: `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`.
- Leave requests with automated administrative approval pipeline.

#### 5. Coursework & LMS Subsystem (`assignments`)
- Homework publishing, submission tracking, qualitative teacher feedback, and score recording.
- Securely embedded into Parent Portal for child homework viewing and submission.

#### 6. Examination & Grading Engine (`examinations`)
- Exam schedules mapped to rooms and invigilators.
- Automated marks-to-grade scaling:
  - $\ge 90\% \rightarrow A+$ (GPA 4.0)
  - $\ge 80\% \rightarrow A$ (GPA 3.7)
  - $\ge 70\% \rightarrow B$ (GPA 3.0)
  - $\ge 50\% \rightarrow C$ (GPA 2.0)
  - $< 50\% \rightarrow F$ (GPA 0.0)
- Automated report card aggregation computing cumulative GPAs, percentage scores, and overall letter grade awards.

#### 7. Financial Ledger & Idempotent Payment Subsystem (`finance`)
- Multi-tier fee structures: Tuition, Laboratory, Transportation, Library.
- Student invoicing with status management (`UNPAID`, `PARTIALLY_PAID`, `PAID`).
- **Idempotent Payment Settlement**:
  - Request carries client-generated `idempotencyKey`.
  - Backend verifies whether transaction with key exists; if found, returns original receipt without duplicate debit or invoice balance mutation.
- Real-time reconciliation engine aggregating collected revenue, invoiced balances, and collection efficiency %.

#### 8. HR & Monthly Payroll Engine (`hr`)
- Automated compensation calculation across active staff members.
- Slips breakdown: $Net = Basic + Allowances - Deductions$.

#### 9. Campus Operations & Logistics Subsystem (`operations`)
- **Library**: Book cataloging, ISBN lookup, available copy decrementing upon circulation.
- **Transport**: Fleet vehicles (plate, seating capacity, driver details) and route stops.
- **Inventory**: Consumables and asset tracking with low-stock threshold triggers.

---

### 6. Embedded Child Learning View (Parent Portal)

In strict adherence to Architectural Rule #5:
- **No standalone Student login role** or Student Dashboard exists.
- Parents log in to `/dashboard/parent` and access the **Child Learning View**.
- A multi-child switcher allows seamless toggling between children.
- Data displayed is scoped strictly to the selected child:
  - Classroom schedule and current period status
  - Attendance trends and session history
  - Term report cards and subject grades
  - Assigned homework with submission buttons
  - Fee invoice dues and online payment simulator

---

### 7. Dual Engine Technology Strategy

- **Spring Boot 3 Core (`backend-spring/`)**:
  - Primary enterprise ERP backend.
  - Spring Data JPA, Hibernate, Flyway migrations (`V1`, `V2`, `V3`).
  - Spring Security with JWT validation.
  - Maven multi-module architecture with 25 domain boundaries.
- **FastAPI AI Microservice (`backend/`)**:
  - High-throughput REST API gateway & cognitive AI pipelines.
  - SQLAlchemy 2.0 dual-mode (MySQL 8.0 production / SQLite zero-dependency dev).
  - Pydantic v2 data transfer schemas.
- **React 19 Single Page App (`frontend/`)**:
  - TypeScript, Vite 8.3, Tailwind CSS.
  - TanStack Query for cache invalidation.
  - Reusable components (`ToastProvider`, `Modal`, `DataTable`, `Breadcrumbs`).

---

### 8. Phase 3 Enterprise Operations Architecture

#### 8.1 Multi-Stage Workflow & Approvals Engine (`/workflows`)
- Centralized approval queue for leave applications, tuition fee concessions, and departmental purchase requisitions.
- **Separation of Duties (SoD)**:
  - Strict computational validation: `applicant_id != actor_id`.
  - Self-approvals are rejected with HTTP `403 Forbidden`.
  - Comprehensive action ledger in `approval_actions` recording approving/rejecting actor, timestamp, and comments.

#### 8.2 Omnichannel Communication & Direct Messaging (`/communication`)
- **Institutional Announcements**:
  - Scoped to specific target audiences (`ALL`, `TEACHER`, `PARENT`) or grades.
  - Sticky notices (`is_pinned`), rich text body, and publication scheduling.
- **Parent-Teacher Direct Messaging**:
  - Bidirectional private messaging channel between parents and teachers.
  - Thread tracking with chronological order and unread indicators.

#### 8.3 Multi-Dimensional BI Reports (`/reports`)
- Comprehensive aggregation queries computing:
  - Academic Grade Distributions across classes and subjects.
  - Admissions Funnel Conversion ratios (Enquiries -> Applications -> Verified -> Enrolled).
  - Financial Collection Efficiency and Budget Variance.
- RFC-4180 compliant CSV export engine for external audit and oversight.

---

### 9. Cognitive AI Architecture & Intelligence Pipelines

#### 9.1 RAG School Assistant (`/ai-hub`)
- Chunk-based semantic search across indexed school policies, curriculum guides, and fee bylaws.
- Role-scoped citation verification ensuring users only access policy excerpts permissible by their RBAC role.
- Hallucination prevention: answers are grounded directly in retrieved institutional text chunks.

#### 9.2 Explainable Early-Warning Risk Engine
- Mathematical composite risk score:
  $$R = 0.35 \times \text{AttendanceDeficit} + 0.35 \times \text{GradeDrop} + 0.20 \times \text{MissingWork} + 0.10 \times \text{DisciplinaryRisk}$$
- Risk tiering:
  - $R \ge 70$: `HIGH` Risk (Immediate intervention alert triggered)
  - $40 \le R < 70$: `MEDIUM` Risk (Monitored intervention)
  - $R < 40$: `LOW` Risk (Stable)
- One-click intervention assignment linking teachers to targeted remedial action plans.

#### 9.3 Human-in-the-Loop OCR Processing
- Automated entity extraction from scanned student admission forms and transfer certificates.
- Field extraction confidence scoring ($C \in [0.0, 1.0]$).
- Interactive verification dialog allowing administrative staff to review and edit extracted values before persisting into the database.

#### 9.4 Predictive Analytics & Telemetry
- Multi-period admission conversion forecasting.
- 90-day cash flow and fee collection projections.
- Telemetry monitoring LLM token consumption, vector search latencies, and service SLAs.

---

### 10. Containerization & Production Cloud Infrastructure

- **Docker Multi-Container Orchestration (`docker-compose.yml`)**:
  - Multi-tier deployment uniting MySQL 8.0, Redis 7.2 Alpine, Spring Boot 3 Core, FastAPI AI microservice, and Nginx React SPA.
  - Automated database health checks and graceful startup dependency chains.
- **Production AWS Topology**:
  - AWS ECS Fargate container tasks with horizontal auto-scaling.
  - Amazon Aurora MySQL 8.0 Multi-AZ cluster.
  - Amazon ElastiCache Redis cluster with automatic failover.
  - AWS Secrets Manager and Parameter Store for zero-plaintext secret injection.
  - AWS CloudFront CDN for edge caching and DDoS mitigation.

