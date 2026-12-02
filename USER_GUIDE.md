# NUVOX Smart School Management ERP — Official User Guide

Welcome to **NUVOX**, an enterprise-grade, multi-campus school management platform powered by modern AI intelligence and dual-engine architecture (Spring Boot 3 + FastAPI).

This user guide walks each stakeholder through their customized portal, features, and workflows.

---

## 1. Getting Started & Logging In

1. Open your browser and navigate to `http://localhost:5173` (or your campus production URL).
2. Enter your enterprise credentials:
   - **Email**: Your assigned institutional email.
   - **Password**: Your secure password.
3. Upon authentication, you will be directed to your role-specific dashboard.
4. If you have multi-campus privileges (e.g. Super Admin), use the **Campus Switcher** dropdown in the navigation header to switch campuses.

---

## 2. Stakeholder Dashboards & Core Workflows

### 2.1 Super Admin Portal (`/dashboard/super-admin`)
Designed for executive leadership, group directors, and regional board administrators.

- **Cross-Campus Overview**: View consolidated enrollment metrics across campuses, faculty counts, and financial revenue.
- **Campus Benchmarks**: Compare average attendance rates, academic performance indexes, and collection efficiencies between branches.
- **Audit Logs (`/audit-logs`)**: Complete tamper-evident audit trail capturing actor, IP address, timestamp, action type, and JSON payload diffs.
- **Global Settings & Telemetry (`/ai-hub`)**: Inspect AI model token usage, RAG retrieval latencies, and service health metrics.

---

### 2.2 School Admin / Principal Portal (`/dashboard/school-admin`)
Designed for school principals, vice principals, and operational campus heads.

- **Admissions Pipeline (`/admissions`)**:
  - Review incoming inquiries and online applications.
  - Audit verified student documents (birth certificates, transfer certificates, immunizations).
  - 1-Click Approval with automated generation of official Admission Numbers (`ADM-2026-XXXX`).
- **Student 360° Directory (`/students`)**:
  - Search, filter by grade and section, and inspect 360° student records.
  - View confidential medical and disciplinary notes.
  - Link multiple guardians with emergency contact designations.
- **Staff & Faculty Administration (`/staff`)**:
  - Maintain faculty credentials, qualifications (`M.Sc., B.Ed.`), and subject specializations.
  - Monitor weekly teaching workload (maximum periods per week).
- **Intelligent Timetable Scheduler (`/timetable`)**:
  - Configure academic classes, sections, rooms, and periods.
  - Utilize automated clash detection to prevent teacher, room, or section double-booking conflicts.
- **Enterprise Approval Inbox (`/approvals`)**:
  - Review multi-stage approval requests (leave applications, fee concessions, budget purchase requisitions).
  - Enforces separation-of-duties: applicants cannot approve their own requests.
- **Institutional Communication (`/communication`)**:
  - Publish campus-wide or grade-targeted official announcements with pinned notices.

---

### 2.3 Teacher Portal (`/dashboard/teacher`)
Designed for instructional faculty, subject teachers, and classroom mentors.

- **Daily Roll-Call & Attendance (`/attendance`)**:
  - Mark daily morning or period roll-calls with one click (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`).
  - Real-time computation of attendance rates and student streaks.
- **Coursework & Homework LMS (`/assignments`)**:
  - Create and publish assignments with instructions, attached files, max marks, and due dates.
  - Review student submissions, assign scores, and provide qualitative feedback.
- **Examination Grading Grid (`/examinations`)**:
  - Enter test scores across scheduled exam cycles (Unit Tests, Mid-Terms, Finals).
  - Automated letter grade computation (`A+`, `A`, `B`, `C`, `F`) and printable official report cards.
- **AI Academic Early-Warning Radar (`/ai-hub`)**:
  - Identify students showing signs of academic decline or chronic absenteeism before it becomes critical.
  - Assign tailored remedial interventions (peer tutoring, parent conference, counseling).
- **Parent-Teacher Direct Messaging (`/communication`)**:
  - Private, FERPA-compliant two-way messaging threads between teachers and guardians.

---

### 2.4 Parent Portal with Child Learning View (`/dashboard/parent`)
> **Important Architectural Mandate (Rule #5)**: NUVOX does not feature a separate Student Dashboard or student login account. All student academics, daily schedules, homework, and fees are centralized inside the Parent Portal as an embedded **Child Learning View**.

- **Multi-Child Switcher**:
  - Toggle between all enrolled siblings (e.g. Aryan Sharma in Grade 10 vs Ananya Sharma in Grade 6) with a single click.
- **Child Learning View**:
  - **Live Class Schedule**: Current period, upcoming subjects, room numbers, and teacher names.
  - **Attendance Record**: Overall attendance percentage, breakdown of present vs excused days, and medical leaves.
  - **Academic Progress**: Term marks, GPA progression, and downloadable PDF report cards.
  - **Homework & Submissions**: View assigned coursework, upload homework documents, and view teacher feedback.
- **Fee Invoicing & Payment Simulator (`/finance`)**:
  - View quarterly or annual tuition invoices.
  - Pay online via the simulated idempotent payment gateway (Credit Card, Net Banking, UPI).
  - Download official payment receipts with unique receipt numbers (`REC-2026-XXXX`).

---

### 2.5 Accountant & HR Portal (`/dashboard/accountant`)
Designed for school bursars, finance controllers, and payroll officers.

- **Fee Structures & Invoicing (`/finance`)**:
  - Configure tuition, transport, laboratory, and library fee heads.
  - Batch generate student invoices with due dates and late fee thresholds.
- **Payment Collection & Idempotency**:
  - Process cash, check, and digital collections with cryptographic idempotency keys preventing accidental double debits.
- **Financial Reconciliation Dashboard (`/finance`)**:
  - Real-time balance ledger: Total Billed, Total Collected, Unpaid Receivables, and Collection Rate %.
  - One-click export to RFC-4180 compliant CSV.
- **Faculty Payroll Engine (`/hr`)**:
  - Calculate monthly compensation including basic pay, allowances (HRA, DA), and tax deductions.
  - Generate comprehensive salary slips.
- **Concession & Expense Approvals (`/approvals`)**:
  - Review tuition fee waiver requests and departmental expense claims.

---

## 3. Cognitive AI Intelligence Hub (`/ai-hub`)

The NUVOX AI Hub provides 5 cutting-edge operational tools:

1. **RAG School Assistant**:
   - Ask questions about school policies, examination bylaws, fee refund rules, and holiday schedules.
   - Every answer cites verified institutional policy documents with source references and relevance scores.
2. **Academic Early-Warning Engine**:
   - Computes weighted composite risk scores ($R \in [0, 100]$) based on attendance decline, grade drops, and missing homework.
   - Highlights high-risk, moderate-risk, and stable students with one-click intervention assignments.
3. **Human-in-the-Loop OCR Verification**:
   - Upload admission documents, birth certificates, transcripts, or transfer certificates.
   - Extracts candidate name, date of birth, guardian name, and prior school with confidence scores.
   - Staff can review, correct, and confirm extracted values before committing to the database.
4. **Predictive Analytics**:
   - Multi-period admission conversion projections.
   - 90-day cash flow and fee collection forecasting with confidence intervals.
5. **AI Telemetry & Health Monitoring**:
   - Real-time tracking of active LLM models, vector indexing speed, p95 query latency, and daily token budgets.

---

## 4. Security & Compliance Best Practices

- **Never share passwords**: All actions are audited with your identity, IP, and timestamp.
- **Confidential Records**: Student medical data and disciplinary incident logs are restricted to authorized school counselors, medical staff, and principals.
- **Separation of Duties**: Requests for budget approvals, fee waivers, and leaves cannot be approved by the submitting user.
- **Session Expiry**: Sessions automatically refresh in the background; idle sessions expire after 24 hours.

