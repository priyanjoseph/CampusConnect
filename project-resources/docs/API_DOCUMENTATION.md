# NUVOX – Smart School Management ERP
## REST API Documentation & OpenAPI Specification

---

### 1. Protocol Standards & Envelopes

All REST APIs conform to standard HTTP semantics, JSON payloads, and versioned routes under `/api/v1/`.

#### Standard Success Response (`200 OK`, `201 Created`)
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully",
  "timestamp": "2026-11-19T09:30:00Z"
}
```

#### Standard Error Response (`400`, `401`, `403`, `404`, `422`, `500`)
```json
{
  "success": false,
  "error": {
    "code": "CAMPUS_ACCESS_DENIED",
    "message": "User is not authorized to access the specified campus context",
    "details": null
  },
  "timestamp": "2026-11-19T09:30:00Z"
}
```

#### Required Headers
- `Authorization`: `Bearer <jwt_access_token>` (for protected endpoints)
- `X-Campus-Id`: Active campus identifier UUID (validates user affiliation)
- `Content-Type`: `application/json`

---

### 2. Authentication & Identity Endpoints

#### `POST /api/v1/auth/login`
Authenticates a user by email and password, returning JWT access and refresh tokens along with profile and permitted campuses.

- **Request Body**:
  ```json
  {
    "email": "admin@nuvox.edu",
    "password": "Password123!",
    "remember_me": true
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "d8f7e2a1...",
    "token_type": "bearer",
    "expires_in": 900,
    "user": {
      "id": "u-admin-01",
      "email": "admin@nuvox.edu",
      "full_name": "Dr. Eleanor Vance",
      "roles": ["SUPER_ADMIN"],
      "permissions": ["org:manage", "campus:manage", "users:admin", "audit:read"],
      "active_campus_id": "c-downtown-01",
      "campuses": [
        {"id": "c-downtown-01", "name": "Downtown Central Campus", "code": "NUVOX-DT"},
        {"id": "c-northfield-02", "name": "Northfield Academic Campus", "code": "NUVOX-NF"}
      ]
    }
  }
  ```

#### `POST /api/v1/auth/refresh`
Rotates the refresh token and returns a new access token.

#### `GET /api/v1/auth/me`
Retrieves current authenticated user's profile, role assignments, and campus memberships.

#### `POST /api/v1/auth/switch-campus`
Updates the active campus context for the user session after verifying permissions.

---

### 3. Stakeholder Dashboards & Architectural Rule #5

#### `GET /api/v1/dashboard/super-admin`
Aggregates enterprise multi-campus KPIs, student counts, faculty counts, total YTD revenue, and recent audit logs.

#### `GET /api/v1/dashboard/school-admin`
Retrieves campus-specific operational indicators: today's attendance %, staff on duty, pending admissions, and alert items.

#### `GET /api/v1/dashboard/teacher`
Fetches the logged-in teacher's daily class schedule, quick attendance register, and pending assignment submissions to grade.

#### `GET /api/v1/dashboard/parent?child_id={childId}`
**Enforces Architectural Rule #5**: Retrieves the embedded **Child Learning View**:
- Selected child's profile & attendance metrics
- Today's classroom schedule
- Current academic grades with trend indicators
- Pending and submitted coursework
- Fee ledger with upcoming installment balance and online payment triggers
- Multi-child switcher lists all linked children

#### `GET /api/v1/dashboard/finance-hr`
Returns accountant KPI cards: MTD fee collections, outstanding dues, staff payroll progress %, and transaction log.

---

### 4. Phase 2 Core School ERP Endpoints (`/api/v1/core/...`)

#### Module 1: Admissions and Enrollment
- `GET /api/v1/core/admissions/enquiries`: List enquiries for active campus.
- `POST /api/v1/core/admissions/enquiries`: Create admission enquiry.
- `GET /api/v1/core/admissions/applications`: List applications in pipeline.
- `POST /api/v1/core/admissions/applications`: Submit new admission application.
- `PUT /api/v1/core/admissions/applications/{id}/status`: Transition status (`SUBMITTED`, `DOCUMENTS_VERIFIED`, `APPROVED`, `REJECTED`).
- `POST /api/v1/core/admissions/applications/{id}/enroll`: 1-Click enrollment generating `ADM-2026-XXXX`.

#### Module 2: Student 360° Management
- `GET /api/v1/core/students?q={query}`: Search and list students.
- `POST /api/v1/core/students`: Enroll student manually.
- `GET /api/v1/core/students/{id}`: Student bio and contact info.
- `GET /api/v1/core/students/{id}/360`: Full 360° view including guardians, medical record, disciplinary incidents, attendance %, unpaid dues.

#### Module 3: Faculty and Staff Management
- `GET /api/v1/core/staff`: Directory of faculty and non-teaching staff.
- `POST /api/v1/core/staff`: Register staff member with auto Employee ID (`EMP-2026-XXXX`).

#### Module 4: Academic Configuration
- `GET /api/v1/core/academics/years`: List academic years.
- `POST /api/v1/core/academics/years`: Configure new academic year.
- `GET /api/v1/core/academics/classes`: List class levels.
- `POST /api/v1/core/academics/classes`: Create school class.
- `GET /api/v1/core/academics/sections?class_id={id}`: List sections with rooms and capacities.
- `POST /api/v1/core/academics/sections`: Create class section.
- `GET /api/v1/core/academics/subjects`: List academic subjects and credit units.
- `POST /api/v1/core/academics/subjects`: Create curriculum subject.
- `GET /api/v1/core/academics/allocations`: List teacher-to-subject allocations.
- `POST /api/v1/core/academics/allocations`: Assign faculty to section with periods/week.

#### Module 5: Intelligent Timetable Engine
- `GET /api/v1/core/timetable?section_id={id}`: Get weekly timetable matrix with slots.
- `POST /api/v1/core/timetable/generate`: Constraint-based schedule generation.
- `POST /api/v1/core/timetable/slots`: Add individual slot.
- `POST /api/v1/core/timetable/check-clash`: Real-time clash detection returning `{ clash: boolean, reason: string }`.

#### Module 6: Attendance Management
- `GET /api/v1/core/attendance/students?date={date}&section_id={id}`: Daily attendance roll-call.
- `POST /api/v1/core/attendance/bulk`: Record classroom attendance in single transaction.
- `GET /api/v1/core/attendance/leaves`: View student/staff leave applications.
- `POST /api/v1/core/attendance/leaves`: Submit leave application.
- `PUT /api/v1/core/attendance/leaves/{id}/status`: Approve or reject leave.

#### Module 7: Assignments & LMS
- `GET /api/v1/core/assignments?section_id={id}`: List coursework assignments.
- `POST /api/v1/core/assignments`: Publish assignment with max marks and due date.
- `GET /api/v1/core/assignments/{id}/submissions`: View submissions.
- `POST /api/v1/core/assignments/{id}/submit`: Submit homework (student/parent view).
- `POST /api/v1/core/assignments/submissions/{id}/grade`: Teacher grading and feedback.

#### Module 8: Examination & Results
- `GET /api/v1/core/examinations`: List exam cycles.
- `POST /api/v1/core/examinations`: Create exam cycle.
- `GET /api/v1/core/examinations/schedules?examination_id={id}`: List subject exam slots.
- `POST /api/v1/core/examinations/schedules`: Schedule exam slot.
- `GET /api/v1/core/examinations/marks?schedule_id={id}`: Marks entry grid.
- `POST /api/v1/core/examinations/marks`: Record student scores with automatic letter grading.
- `GET /api/v1/core/examinations/report-card/{studentId}`: Generate official printable report card transcript.

#### Module 9: Fees and Financial Management
- `GET /api/v1/core/finance/fee-structures`: List institutional fee heads.
- `POST /api/v1/core/finance/fee-structures`: Define fee head.
- `GET /api/v1/core/finance/invoices?student_id={id}`: Student invoice ledger.
- `POST /api/v1/core/finance/invoices`: Bill student invoice.
- `GET /api/v1/core/finance/payments`: Payment receipts ledger.
- `POST /api/v1/core/finance/payments`: Process payment with client-provided `idempotency_key`.
- `GET /api/v1/core/finance/reconcile`: Daily financial reconciliation metrics.

#### Module 10: HR and Payroll
- `GET /api/v1/core/hr/salary-slips`: List monthly salary slips.
- `POST /api/v1/core/hr/generate-payroll`: Generate payroll for active staff for given month/year.

#### Module 11: Campus Operations
- `GET /api/v1/core/operations/library/books`: Library catalog.
- `POST /api/v1/core/operations/library/books`: Catalog new book.
- `GET /api/v1/core/operations/transport/routes`: Bus routes.
- `POST /api/v1/core/operations/transport/routes`: Register bus route.
- `GET /api/v1/core/operations/transport/vehicles`: Bus fleet.
- `POST /api/v1/core/operations/transport/vehicles`: Register vehicle.
- `GET /api/v1/core/operations/inventory/items`: Asset and stock register.
- `POST /api/v1/core/operations/inventory/items`: Register inventory item with minimum threshold alert.

---

### 5. Phase 3 Enterprise & AI Intelligence Endpoints

#### Module 12: Enterprise Approvals & Workflows
- `GET /api/v1/workflows/approvals?status={status}&request_type={type}`: List approval requests.
- `POST /api/v1/workflows/approvals`: Create new multi-stage approval request (leave, fee concession, purchase requisition).
- `POST /api/v1/workflows/approvals/{id}/action`: Process approval action (`APPROVED`, `REJECTED`, `RETURNED`) with comments.
  - *Enforcement*: Separation of duties (HTTP `403 Forbidden` if `applicant_id == actor_id`).

#### Module 13: Omnichannel Communication & Direct Messaging
- `GET /api/v1/communication/announcements?target_audience={aud}`: List campus announcements.
- `POST /api/v1/communication/announcements`: Publish announcement with target audience, grade filter, and pin toggle.
- `GET /api/v1/communication/messages?recipient_id={id}`: List direct messages.
- `POST /api/v1/communication/messages`: Send direct parent-teacher message.
- `PUT /api/v1/communication/messages/{id}/read`: Mark message as read.

#### Module 14: Multi-Dimensional BI Reports
- `GET /api/v1/reports/academic-performance?academic_year_id={id}`: Grade distributions, GPA averages, pass rates.
- `GET /api/v1/reports/admissions-conversion?academic_year_id={id}`: Funnel conversion metrics.
- `GET /api/v1/reports/financial-collections`: Billed vs collected amounts, fee head distribution, budget variance.
- `GET /api/v1/reports/export-csv?report_type={type}`: Download RFC-4180 compliant CSV export file.

#### Module 15: Cognitive AI Intelligence Hub
- **RAG School Assistant**:
  - `POST /api/v1/ai/assistant/chat`: Query the AI assistant with natural language questions; returns response grounded in verified institutional citations and relevance scores.
  - `GET /api/v1/ai/assistant/history`: Fetch conversation chat history.
- **Explainable Early-Warning Risk Engine**:
  - `GET /api/v1/ai/early-warning?risk_level={HIGH|MEDIUM|LOW}`: Fetch students flagged with composite risk scores and breakdown factors.
  - `POST /api/v1/ai/early-warning/interventions`: Assign remedial action plan to at-risk student.
- **Human-in-the-Loop OCR Engine**:
  - `POST /api/v1/ai/ocr/process`: Upload scanned admission document/certificate; extracts candidate entities with confidence scores.
  - `POST /api/v1/ai/ocr/verify`: Human confirmation and database commitment of verified extracted fields.
- **Predictive Analytics & AI Telemetry**:
  - `GET /api/v1/ai/predictive/admissions`: Multi-period admission conversion projections.
  - `GET /api/v1/ai/predictive/finance`: 90-day cash flow and fee collection forecasting with confidence intervals.
  - `GET /api/v1/ai/admin/stats`: Active model name, prompt tokens, completion tokens, average latency.
  - `GET /api/v1/ai/admin/health`: Real-time health status of AI services and vector index.
