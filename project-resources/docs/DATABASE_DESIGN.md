# NUVOX – Smart School Management ERP
## Relational Database Architecture Specification (MySQL 8.0)

---

### 1. Database Overview & Design Principles

The database is built on **MySQL 8.0 with InnoDB engine**, with UTF8MB4 encoding and strict foreign key integrity:

- **Primary Keys**: Universally unique identifiers (`VARCHAR(36)` / UUIDv4) or auto-incrementing `BIGINT UNSIGNED` for high-volume logs.
- **Multi-Campus Partition Key**: Every campus-bound table contains a non-nullable `campus_id` foreign key indexed for rapid partition filtering and strict data isolation.
- **Audit Columns**: Every table inherits `created_at TIMESTAMP`, `updated_at TIMESTAMP`, and `is_active BOOLEAN`.
- **Soft Deletion**: Records support `deleted_at TIMESTAMP NULL` where historical audits must be preserved.

---

### 2. Entity-Relationship Model (Phase 1 & Phase 2 Core ERP)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ CAMPUSES : "owns"
    CAMPUSES ||--o{ ACADEMIC_YEARS : "schedules"
    CAMPUSES ||--o{ SCHOOL_CLASSES : "defines"
    SCHOOL_CLASSES ||--o{ CLASS_SECTIONS : "contains"
    CAMPUSES ||--o{ ACADEMIC_SUBJECTS : "offers"
    CLASS_SECTIONS ||--o{ SUBJECT_ALLOCATIONS : "allocates"
    ACADEMIC_SUBJECTS ||--o{ SUBJECT_ALLOCATIONS : "taught_in"
    STAFF_MEMBERS ||--o{ SUBJECT_ALLOCATIONS : "assigned_to"
    
    CAMPUSES ||--o{ ADMISSION_APPLICATIONS : "receives"
    ADMISSION_APPLICATIONS ||--o| STUDENTS : "enrolls"
    CAMPUSES ||--o{ STUDENTS : "enrolls"
    STUDENTS ||--o{ STUDENT_GUARDIANS : "linked_to"
    STUDENTS ||--o| STUDENT_MEDICAL_RECORDS : "tracks"
    STUDENTS ||--o{ STUDENT_DISCIPLINARY_RECORDS : "logs"
    
    CLASS_SECTIONS ||--o{ TIMETABLES : "scheduled_in"
    TIMETABLES ||--o{ TIMETABLE_SLOTS : "contains"
    
    STUDENTS ||--o{ STUDENT_ATTENDANCES : "records"
    CAMPUSES ||--o{ LEAVE_APPLICATIONS : "reviews"
    
    CLASS_SECTIONS ||--o{ ASSIGNMENTS : "assigns"
    ASSIGNMENTS ||--o{ ASSIGNMENT_SUBMISSIONS : "receives"
    STUDENTS ||--o{ ASSIGNMENT_SUBMISSIONS : "submits"
    
    CAMPUSES ||--o{ EXAMINATIONS : "conducts"
    EXAMINATIONS ||--o{ EXAM_SCHEDULES : "schedules"
    EXAM_SCHEDULES ||--o{ EXAM_MARKS : "evaluates"
    STUDENTS ||--o{ EXAM_MARKS : "scored_by"
    
    CAMPUSES ||--o{ FEE_STRUCTURES : "establishes"
    STUDENTS ||--o{ INVOICES : "billed_to"
    INVOICES ||--o{ PAYMENTS : "settled_by"
    
    STAFF_MEMBERS ||--o{ SALARY_SLIPS : "disburses"
    CAMPUSES ||--o{ LIBRARY_BOOKS : "catalogs"
    CAMPUSES ||--o{ TRANSPORT_ROUTES : "routes"
    CAMPUSES ||--o{ TRANSPORT_VEHICLES : "operates"
    CAMPUSES ||--o{ INVENTORY_ITEMS : "stocks"
```

---

### 3. Flyway Migration Version History

| Migration Version | Description | Key Tables Created |
|---|---|---|
| `V1__init_schema.sql` | Phase 1 Foundation & IAM | `organizations`, `campuses`, `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_campuses`, `refresh_tokens`, `audit_logs`, `system_settings` |
| `V2__core_school_erp_schema.sql` | Phase 2 Core ERP Modules | `academic_years`, `school_classes`, `class_sections`, `academic_subjects`, `subject_allocations`, `admission_enquiries`, `admission_applications`, `students`, `student_guardians`, `student_medical_records`, `student_disciplinary_records`, `staff_members`, `timetables`, `timetable_slots`, `student_attendances`, `staff_attendances`, `leave_applications`, `assignments`, `assignment_submissions`, `examinations`, `exam_schedules`, `exam_marks`, `fee_structures`, `invoices`, `payments`, `salary_slips`, `library_books`, `transport_routes`, `transport_vehicles`, `inventory_items`, `clinic_visits` |

---

### 4. Phase 2 Relational Schema Definitions (DDL)

```sql
-- 1. Academic Years
CREATE TABLE academic_years (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ay_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- 2. School Classes & Sections
CREATE TABLE school_classes (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    grade_level INT NOT NULL,
    CONSTRAINT fk_sc_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE class_sections (
    id VARCHAR(36) PRIMARY KEY,
    school_class_id VARCHAR(36) NOT NULL,
    name VARCHAR(50) NOT NULL,
    room_number VARCHAR(50),
    capacity INT NOT NULL DEFAULT 40,
    CONSTRAINT fk_sec_class FOREIGN KEY (school_class_id) REFERENCES school_classes(id) ON DELETE CASCADE
);

-- 3. Academic Subjects & Teacher Allocations
CREATE TABLE academic_subjects (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL,
    credits INT NOT NULL DEFAULT 3,
    CONSTRAINT fk_sub_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE subject_allocations (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    teacher_id VARCHAR(36) NOT NULL,
    periods_per_week INT NOT NULL DEFAULT 5,
    CONSTRAINT fk_sa_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_sa_sec FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE,
    CONSTRAINT fk_sa_sub FOREIGN KEY (subject_id) REFERENCES academic_subjects(id) ON DELETE CASCADE
);

-- 4. Admissions: Enquiries & Applications
CREATE TABLE admission_enquiries (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    grade_applying VARCHAR(50) NOT NULL,
    parent_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'NEW',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_enq_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE admission_applications (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    application_number VARCHAR(50) NOT NULL UNIQUE,
    student_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(20),
    grade_applying VARCHAR(50) NOT NULL,
    parent_name VARCHAR(100) NOT NULL,
    parent_email VARCHAR(100) NOT NULL,
    parent_phone VARCHAR(30) NOT NULL,
    address TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED',
    documents_verified BOOLEAN NOT NULL DEFAULT FALSE,
    review_notes TEXT,
    enrolled_student_id VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_app_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- 5. Student Information System (SIS)
CREATE TABLE students (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    admission_number VARCHAR(50) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(20),
    class_grade VARCHAR(50) NOT NULL,
    section VARCHAR(20) NOT NULL,
    roll_number INT,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    admission_date DATE NOT NULL,
    emergency_phone VARCHAR(30),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_stu_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE student_guardians (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL,
    guardian_name VARCHAR(100) NOT NULL,
    relationship VARCHAR(50) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(100),
    is_primary BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_sg_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE student_medical_records (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL UNIQUE,
    blood_group VARCHAR(10),
    allergies TEXT,
    medical_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sm_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE student_disciplinary_records (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL,
    incident_date DATE NOT NULL,
    incident_type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    action_taken VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sd_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 6. Faculty & Staff Directory
CREATE TABLE staff_members (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(30),
    role VARCHAR(50) NOT NULL,
    department VARCHAR(100) NOT NULL,
    designation VARCHAR(100) NOT NULL,
    qualification VARCHAR(255),
    employment_status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    join_date DATE NOT NULL,
    workload_periods_per_week INT NOT NULL DEFAULT 20,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_stf_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- 7. Intelligent Timetable Engine
CREATE TABLE timetables (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tt_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_tt_sec FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE
);

CREATE TABLE timetable_slots (
    id VARCHAR(36) PRIMARY KEY,
    timetable_id VARCHAR(36) NOT NULL,
    day_of_week VARCHAR(20) NOT NULL,
    period_number INT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    teacher_id VARCHAR(36) NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    CONSTRAINT fk_tts_tt FOREIGN KEY (timetable_id) REFERENCES timetables(id) ON DELETE CASCADE,
    CONSTRAINT fk_tts_sub FOREIGN KEY (subject_id) REFERENCES academic_subjects(id) ON DELETE CASCADE
);

-- 8. Classroom Attendance & Leaves
CREATE TABLE student_attendances (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    remarks VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_att_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE leave_applications (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    applicant_type VARCHAR(20) NOT NULL,
    applicant_id VARCHAR(36) NOT NULL,
    applicant_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lv_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- 9. Assignments & LMS
CREATE TABLE assignments (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    teacher_id VARCHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    max_marks INT NOT NULL DEFAULT 100,
    due_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_asg_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE assignment_submissions (
    id VARCHAR(36) PRIMARY KEY,
    assignment_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    submission_text TEXT,
    file_url VARCHAR(255),
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED',
    marks_awarded INT,
    feedback TEXT,
    CONSTRAINT fk_asub_asg FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE
);

-- 10. Examinations & Grading
CREATE TABLE examinations (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    exam_type VARCHAR(50) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_exam_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE exam_schedules (
    id VARCHAR(36) PRIMARY KEY,
    examination_id VARCHAR(36) NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    max_marks INT NOT NULL DEFAULT 100,
    passing_marks INT NOT NULL DEFAULT 40,
    CONSTRAINT fk_exs_exam FOREIGN KEY (examination_id) REFERENCES examinations(id) ON DELETE CASCADE
);

CREATE TABLE exam_marks (
    id VARCHAR(36) PRIMARY KEY,
    exam_schedule_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    admission_number VARCHAR(50) NOT NULL,
    marks_obtained INT NOT NULL,
    grade VARCHAR(10) NOT NULL,
    remarks VARCHAR(255),
    CONSTRAINT fk_exm_sch FOREIGN KEY (exam_schedule_id) REFERENCES exam_schedules(id) ON DELETE CASCADE
);

-- 11. Fees & Financial Ledger
CREATE TABLE fee_structures (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    class_grade VARCHAR(50) NOT NULL,
    fee_category VARCHAR(50) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    frequency VARCHAR(50) NOT NULL,
    CONSTRAINT fk_fs_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE invoices (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    paid_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    due_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'UNPAID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inv_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_inv_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE payments (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    invoice_id VARCHAR(36) NOT NULL,
    transaction_reference VARCHAR(100) NOT NULL UNIQUE,
    amount DECIMAL(10, 2) NOT NULL,
    payment_mode VARCHAR(50) NOT NULL,
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) NOT NULL DEFAULT 'SUCCESS',
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    receipt_url VARCHAR(255),
    CONSTRAINT fk_pay_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_pay_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

-- 12. HR & Payroll
CREATE TABLE salary_slips (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    staff_id VARCHAR(36) NOT NULL,
    staff_name VARCHAR(100) NOT NULL,
    employee_id VARCHAR(50) NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    basic_salary DECIMAL(10, 2) NOT NULL,
    allowances DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    deductions DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    net_salary DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'GENERATED',
    paid_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sal_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- 13. Campus Operations: Library, Transport, Inventory
CREATE TABLE library_books (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    author VARCHAR(100) NOT NULL,
    isbn VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL,
    total_copies INT NOT NULL DEFAULT 1,
    available_copies INT NOT NULL DEFAULT 1,
    CONSTRAINT fk_bk_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE transport_routes (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    route_name VARCHAR(100) NOT NULL,
    route_code VARCHAR(50) NOT NULL UNIQUE,
    start_point VARCHAR(100) NOT NULL,
    end_point VARCHAR(100) NOT NULL,
    pickup_points_json JSON,
    CONSTRAINT fk_rt_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE transport_vehicles (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    vehicle_number VARCHAR(50) NOT NULL UNIQUE,
    vehicle_type VARCHAR(50) NOT NULL,
    capacity INT NOT NULL,
    driver_name VARCHAR(100) NOT NULL,
    driver_phone VARCHAR(30) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT fk_vh_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE inventory_items (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    item_name VARCHAR(100) NOT NULL,
    item_code VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    unit VARCHAR(20) NOT NULL,
    min_threshold INT NOT NULL DEFAULT 10,
    unit_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_invitem_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- ==========================================
-- PHASE 3 SCHEMA EXTENSIONS (Flyway V3)
-- ==========================================

-- 14. Enterprise Approvals Subsystem
CREATE TABLE approval_requests (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    request_type VARCHAR(50) NOT NULL, -- LEAVE, FEE_CONCESSION, PURCHASE_REQUISITION, BUDGET
    title VARCHAR(200) NOT NULL,
    description TEXT,
    applicant_id VARCHAR(36) NOT NULL,
    applicant_name VARCHAR(150) NOT NULL,
    applicant_role VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, CANCELLED
    current_stage INT NOT NULL DEFAULT 1,
    total_stages INT NOT NULL DEFAULT 1,
    amount DECIMAL(12, 2) DEFAULT NULL,
    metadata_json JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_appreq_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    INDEX idx_appreq_status (campus_id, status),
    INDEX idx_appreq_applicant (applicant_id)
);

CREATE TABLE approval_actions (
    id VARCHAR(36) PRIMARY KEY,
    request_id VARCHAR(36) NOT NULL,
    actor_id VARCHAR(36) NOT NULL,
    actor_name VARCHAR(150) NOT NULL,
    actor_role VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL, -- APPROVED, REJECTED, RETURNED
    stage_number INT NOT NULL,
    comments TEXT,
    action_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_appact_req FOREIGN KEY (request_id) REFERENCES approval_requests(id) ON DELETE CASCADE,
    INDEX idx_appact_req (request_id)
);

-- 15. Institutional Communication & Messaging
CREATE TABLE school_announcements (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    target_audience VARCHAR(50) NOT NULL DEFAULT 'ALL', -- ALL, TEACHER, PARENT, STAFF
    grade_level VARCHAR(50) DEFAULT NULL,
    published_by_id VARCHAR(36) NOT NULL,
    published_by_name VARCHAR(150) NOT NULL,
    is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ann_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    INDEX idx_ann_campus_pub (campus_id, published_at DESC)
);

CREATE TABLE direct_messages (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    sender_id VARCHAR(36) NOT NULL,
    sender_name VARCHAR(150) NOT NULL,
    sender_role VARCHAR(50) NOT NULL,
    recipient_id VARCHAR(36) NOT NULL,
    recipient_name VARCHAR(150) NOT NULL,
    recipient_role VARCHAR(50) NOT NULL,
    subject VARCHAR(200) DEFAULT NULL,
    message_body TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_dm_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    INDEX idx_dm_recipient (recipient_id, is_read),
    INDEX idx_dm_sender (sender_id)
);

-- 16. Financial Approvals: Concessions & Expenses
CREATE TABLE fee_concessions (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    concession_type VARCHAR(50) NOT NULL, -- MERIT, NEED_BASED, SIBLING, STAFF_CHILD
    percentage DECIMAL(5, 2) DEFAULT NULL,
    fixed_amount DECIMAL(10, 2) DEFAULT NULL,
    reason TEXT NOT NULL,
    approval_request_id VARCHAR(36) DEFAULT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fc_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    INDEX idx_fc_student (student_id)
);

CREATE TABLE expense_records (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    category VARCHAR(50) NOT NULL, -- LAB_EQUIPMENT, MAINTENANCE, EVENTS, SUPPLIES, UTILITIES
    title VARCHAR(200) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    vendor_name VARCHAR(150) DEFAULT NULL,
    expense_date DATE NOT NULL,
    approval_request_id VARCHAR(36) DEFAULT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_exp_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    INDEX idx_exp_campus (campus_id, expense_date)
);

-- 17. Cognitive AI Intelligence & Early-Warning Data
CREATE TABLE student_risk_indicators (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    composite_risk_score DECIMAL(5, 2) NOT NULL, -- 0.00 to 100.00
    risk_level VARCHAR(20) NOT NULL, -- LOW, MEDIUM, HIGH
    attendance_deficit DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    academic_drop DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    missing_assignments_count INT NOT NULL DEFAULT 0,
    disciplinary_incidents_count INT NOT NULL DEFAULT 0,
    explanation_summary TEXT,
    evaluation_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sri_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    INDEX idx_sri_student (student_id),
    INDEX idx_sri_risk (campus_id, risk_level)
);

CREATE TABLE academic_interventions (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    risk_indicator_id VARCHAR(36) DEFAULT NULL,
    intervention_type VARCHAR(50) NOT NULL, -- REMEDIAL_TUTORING, PARENT_CONFERENCE, COUNSELING, ATTENDANCE_CONTRACT
    assigned_by_id VARCHAR(36) NOT NULL,
    assigned_by_name VARCHAR(150) NOT NULL,
    assigned_to_id VARCHAR(36) DEFAULT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ASSIGNED', -- ASSIGNED, IN_PROGRESS, COMPLETED, REVIEWED
    target_date DATE DEFAULT NULL,
    action_plan TEXT NOT NULL,
    outcome_notes TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_actint_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    INDEX idx_actint_student (student_id)
);

-- 18. RAG Knowledge Base & AI Usage Audit
CREATE TABLE ai_knowledge_documents (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) DEFAULT NULL, -- NULL indicates global institutional policy
    document_title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL, -- POLICY, BYLAW, FEE_RULE, CURRICULUM, CALENDAR
    version VARCHAR(20) DEFAULT '1.0',
    content_hash VARCHAR(64) NOT NULL,
    file_path VARCHAR(500) DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ai_document_chunks (
    id VARCHAR(36) PRIMARY KEY,
    document_id VARCHAR(36) NOT NULL,
    chunk_index INT NOT NULL,
    chunk_text TEXT NOT NULL,
    page_number INT DEFAULT NULL,
    section_heading VARCHAR(255) DEFAULT NULL,
    metadata_json JSON,
    CONSTRAINT fk_chunk_doc FOREIGN KEY (document_id) REFERENCES ai_knowledge_documents(id) ON DELETE CASCADE,
    INDEX idx_chunk_doc (document_id)
);

CREATE TABLE ai_usage_logs (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    feature VARCHAR(50) NOT NULL, -- RAG_ASSISTANT, EARLY_WARNING, OCR_PARSER, PREDICTIVE
    model_name VARCHAR(100) NOT NULL,
    prompt_tokens INT NOT NULL DEFAULT 0,
    completion_tokens INT NOT NULL DEFAULT 0,
    total_tokens INT NOT NULL DEFAULT 0,
    latency_ms INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_aiusage_campus (campus_id, created_at)
);
```
