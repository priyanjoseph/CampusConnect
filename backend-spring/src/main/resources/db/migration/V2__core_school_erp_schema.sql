-- NUVOX Smart School Management ERP
-- V2 Flyway Migration: Complete Core School Management System Schema (MySQL 8.0)

-- ============================================================================
-- 1. ACADEMIC STRUCTURES
-- ============================================================================

CREATE TABLE IF NOT EXISTS academic_years (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g. "2026-2027"
    code VARCHAR(30) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ay_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    UNIQUE KEY uq_ay_campus_code (campus_id, code)
);

CREATE TABLE IF NOT EXISTS academic_terms (
    id VARCHAR(36) PRIMARY KEY,
    academic_year_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g. "Term 1 (Fall)"
    code VARCHAR(30) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_term_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS departments (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g. "Science & Mathematics"
    code VARCHAR(30) NOT NULL,
    head_user_id VARCHAR(36),
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_dept_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_dept_head FOREIGN KEY (head_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS school_classes (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g. "Grade 10"
    code VARCHAR(30) NOT NULL,  -- e.g. "GR10"
    display_order INT NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_class_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    UNIQUE KEY uq_class_campus_code (campus_id, code)
);

CREATE TABLE IF NOT EXISTS class_sections (
    id VARCHAR(36) PRIMARY KEY,
    class_id VARCHAR(36) NOT NULL,
    name VARCHAR(50) NOT NULL, -- e.g. "Section A"
    code VARCHAR(30) NOT NULL,
    capacity INT NOT NULL DEFAULT 40,
    class_teacher_user_id VARCHAR(36),
    room_number VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sec_class FOREIGN KEY (class_id) REFERENCES school_classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_sec_teacher FOREIGN KEY (class_teacher_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS academic_subjects (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    department_id VARCHAR(36),
    name VARCHAR(100) NOT NULL, -- e.g. "Advanced Mathematics"
    code VARCHAR(30) NOT NULL,  -- e.g. "MATH-10"
    subject_type VARCHAR(30) NOT NULL DEFAULT 'THEORY', -- THEORY, PRACTICAL, ELECTIVE
    credit_hours DECIMAL(4,2) DEFAULT 4.0,
    pass_marks DECIMAL(5,2) DEFAULT 40.0,
    max_marks DECIMAL(5,2) DEFAULT 100.0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_subj_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_subj_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    UNIQUE KEY uq_subj_campus_code (campus_id, code)
);

CREATE TABLE IF NOT EXISTS subject_allocations (
    id VARCHAR(36) PRIMARY KEY,
    section_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    teacher_user_id VARCHAR(36) NOT NULL,
    periods_per_week INT NOT NULL DEFAULT 5,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sa_section FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE,
    CONSTRAINT fk_sa_subject FOREIGN KEY (subject_id) REFERENCES academic_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_sa_teacher FOREIGN KEY (teacher_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS class_rooms (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(50) NOT NULL, -- e.g. "Lab 201", "Room 101"
    code VARCHAR(30) NOT NULL,
    room_type VARCHAR(50) NOT NULL DEFAULT 'LECTURE_HALL', -- LECTURE_HALL, SCIENCE_LAB, COMPUTER_LAB, AUDITORIUM
    capacity INT NOT NULL DEFAULT 45,
    building VARCHAR(100),
    floor VARCHAR(20),
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_room_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- ============================================================================
-- 2. ADMISSIONS & ENROLLMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS admission_enquiries (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    candidate_name VARCHAR(150) NOT NULL,
    parent_name VARCHAR(150) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    grade_applying VARCHAR(50) NOT NULL,
    source VARCHAR(50) DEFAULT 'WEBSITE', -- WEBSITE, REFERRAL, WALK_IN, SOCIAL_MEDIA
    notes TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'NEW', -- NEW, CONTACTED, CONVERTED_TO_APP, CLOSED
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_enq_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS admission_applications (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    application_number VARCHAR(50) NOT NULL UNIQUE,
    candidate_first_name VARCHAR(100) NOT NULL,
    candidate_last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL,
    target_class_id VARCHAR(36) NOT NULL,
    parent_full_name VARCHAR(150) NOT NULL,
    parent_email VARCHAR(120) NOT NULL,
    parent_phone VARCHAR(30) NOT NULL,
    address TEXT NOT NULL,
    previous_school VARCHAR(150),
    previous_grade_score VARCHAR(50),
    status VARCHAR(30) NOT NULL DEFAULT 'APPLIED', 
    -- APPLIED, UNDER_REVIEW, DOCUMENTS_VERIFIED, APPROVED, REJECTED, ENROLLED, WAITLISTED
    rejection_reason TEXT,
    enrolled_student_id VARCHAR(36),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_app_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_app_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
    CONSTRAINT fk_app_class FOREIGN KEY (target_class_id) REFERENCES school_classes(id) ON DELETE CASCADE
);

-- ============================================================================
-- 3. STUDENTS & 360° SIS
-- ============================================================================

CREATE TABLE IF NOT EXISTS students (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    admission_number VARCHAR(50) NOT NULL UNIQUE,
    roll_number VARCHAR(30),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL,
    blood_group VARCHAR(10),
    email VARCHAR(120),
    phone VARCHAR(30),
    address TEXT,
    class_id VARCHAR(36) NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    admission_date DATE NOT NULL,
    photo_url VARCHAR(255),
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(30),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, TRANSFERRED, GRADUATED, SUSPENDED
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_stu_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_stu_class FOREIGN KEY (class_id) REFERENCES school_classes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_stu_section FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS student_guardians (
    student_id VARCHAR(36) NOT NULL,
    guardian_user_id VARCHAR(36) NOT NULL,
    relationship VARCHAR(50) NOT NULL DEFAULT 'PARENT', -- FATHER, MOTHER, LEGAL_GUARDIAN
    is_primary_contact BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (student_id, guardian_user_id),
    CONSTRAINT fk_sg_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_sg_guardian FOREIGN KEY (guardian_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_medical_records (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL,
    allergies TEXT,
    chronic_conditions TEXT,
    regular_medications TEXT,
    doctor_name VARCHAR(100),
    doctor_phone VARCHAR(30),
    insurance_policy_number VARCHAR(100),
    restricted_access BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_med_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_disciplinary_records (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL,
    incident_date DATE NOT NULL,
    infraction VARCHAR(150) NOT NULL,
    action_taken TEXT NOT NULL,
    reported_by_user_id VARCHAR(36) NOT NULL,
    severity VARCHAR(30) NOT NULL DEFAULT 'MODERATE', -- MINOR, MODERATE, SEVERE
    restricted_access BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_disc_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_disc_reporter FOREIGN KEY (reported_by_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================================
-- 4. STAFF & FACULTY
-- ============================================================================

CREATE TABLE IF NOT EXISTS staff_members (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    designation VARCHAR(100) NOT NULL, -- e.g. "Senior Physics Faculty", "Registrar"
    staff_type VARCHAR(30) NOT NULL DEFAULT 'TEACHING', -- TEACHING, NON_TEACHING, ADMINISTRATIVE, SUPPORT
    department_id VARCHAR(36),
    joining_date DATE NOT NULL,
    qualification VARCHAR(200),
    specialization VARCHAR(150),
    experience_years DECIMAL(4,1) DEFAULT 0,
    basic_salary DECIMAL(10,2) NOT NULL DEFAULT 50000.00,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sm_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_sm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_sm_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- ============================================================================
-- 5. TIMETABLES & SCHEDULING
-- ============================================================================

CREATE TABLE IF NOT EXISTS timetables (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    term_id VARCHAR(36),
    title VARCHAR(150) NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tt_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_tt_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable_slots (
    id VARCHAR(36) PRIMARY KEY,
    timetable_id VARCHAR(36) NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    teacher_user_id VARCHAR(36) NOT NULL,
    room_id VARCHAR(36),
    day_of_week VARCHAR(15) NOT NULL, -- MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY
    period_number INT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ts_tt FOREIGN KEY (timetable_id) REFERENCES timetables(id) ON DELETE CASCADE,
    CONSTRAINT fk_ts_sec FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE,
    CONSTRAINT fk_ts_sub FOREIGN KEY (subject_id) REFERENCES academic_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_ts_tch FOREIGN KEY (teacher_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ts_room FOREIGN KEY (room_id) REFERENCES class_rooms(id) ON DELETE SET NULL,
    -- Hard constraints
    UNIQUE KEY uq_teacher_slot (timetable_id, teacher_user_id, day_of_week, period_number),
    UNIQUE KEY uq_section_slot (timetable_id, section_id, day_of_week, period_number),
    UNIQUE KEY uq_room_slot (timetable_id, room_id, day_of_week, period_number)
);

CREATE TABLE IF NOT EXISTS teacher_substitutions (
    id VARCHAR(36) PRIMARY KEY,
    slot_id VARCHAR(36) NOT NULL,
    substitute_teacher_user_id VARCHAR(36) NOT NULL,
    substitution_date DATE NOT NULL,
    reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sub_slot FOREIGN KEY (slot_id) REFERENCES timetable_slots(id) ON DELETE CASCADE,
    CONSTRAINT fk_sub_tch FOREIGN KEY (substitute_teacher_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================================
-- 6. ATTENDANCE & LEAVES
-- ============================================================================

CREATE TABLE IF NOT EXISTS student_attendances (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL, -- PRESENT, ABSENT, LATE, HALF_DAY, EXCUSED
    period_number INT, -- NULL for whole day daily attendance, 1..8 for period-wise
    remarks VARCHAR(255),
    recorded_by_user_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_att_sec FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE,
    CONSTRAINT fk_att_recorder FOREIGN KEY (recorded_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_student_att_slot (student_id, attendance_date, period_number)
);

CREATE TABLE IF NOT EXISTS staff_attendances (
    id VARCHAR(36) PRIMARY KEY,
    staff_member_id VARCHAR(36) NOT NULL,
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL, -- PRESENT, ABSENT, ON_LEAVE, HALF_DAY, LATE
    check_in_time TIME,
    check_out_time TIME,
    verification_method VARCHAR(30) DEFAULT 'MANUAL', -- MANUAL, BIOMETRIC, RFID, MOBILE_GEO
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_satt_staff FOREIGN KEY (staff_member_id) REFERENCES staff_members(id) ON DELETE CASCADE,
    UNIQUE KEY uq_staff_att_date (staff_member_id, attendance_date)
);

CREATE TABLE IF NOT EXISTS leave_applications (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    applicant_user_id VARCHAR(36) NOT NULL,
    applicant_type VARCHAR(20) NOT NULL, -- STUDENT, STAFF
    leave_type VARCHAR(50) NOT NULL, -- SICK, CASUAL, MATERNITY, EMERGENCY, ACADEMIC
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
    reviewed_by_user_id VARCHAR(36),
    review_comments TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_leave_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_leave_user FOREIGN KEY (applicant_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_leave_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================================
-- 7. ASSIGNMENTS & LMS
-- ============================================================================

CREATE TABLE IF NOT EXISTS assignments (
    id VARCHAR(36) PRIMARY KEY,
    section_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    teacher_user_id VARCHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    max_marks DECIMAL(5,2) NOT NULL DEFAULT 100.0,
    due_date DATETIME NOT NULL,
    attachment_url VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED', -- DRAFT, PUBLISHED, ARCHIVED
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_asgn_sec FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE,
    CONSTRAINT fk_asgn_subj FOREIGN KEY (subject_id) REFERENCES academic_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_asgn_teacher FOREIGN KEY (teacher_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
    id VARCHAR(36) PRIMARY KEY,
    assignment_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    submission_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submission_text TEXT,
    file_attachment_url VARCHAR(255),
    status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED, GRADED, RESUBMITTED, LATE
    obtained_marks DECIMAL(5,2),
    teacher_feedback TEXT,
    graded_by_user_id VARCHAR(36),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_subm_asgn FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    CONSTRAINT fk_subm_stu FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_subm_grader FOREIGN KEY (graded_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uq_asgn_student (assignment_id, student_id)
);

CREATE TABLE IF NOT EXISTS learning_materials (
    id VARCHAR(36) PRIMARY KEY,
    section_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    uploaded_by_user_id VARCHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    material_type VARCHAR(50) NOT NULL DEFAULT 'SYLLABUS_PDF', -- SYLLABUS_PDF, LECTURE_SLIDES, VIDEO_LINK, WORKSHEET
    resource_url VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lm_sec FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE,
    CONSTRAINT fk_lm_subj FOREIGN KEY (subject_id) REFERENCES academic_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lm_uploader FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================================
-- 8. EXAMINATIONS & REPORT CARDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS examinations (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL, -- e.g. "Term 1 Midterm Examinations"
    code VARCHAR(50) NOT NULL,
    exam_type VARCHAR(50) NOT NULL DEFAULT 'TERM_END', -- INTERNAL_ASSESSMENT, PRACTICAL, MID_TERM, TERM_END
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_exam_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_exam_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_schedules (
    id VARCHAR(36) PRIMARY KEY,
    examination_id VARCHAR(36) NOT NULL,
    class_id VARCHAR(36) NOT NULL,
    subject_id VARCHAR(36) NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_marks DECIMAL(5,2) NOT NULL DEFAULT 100.0,
    pass_marks DECIMAL(5,2) NOT NULL DEFAULT 40.0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_es_exam FOREIGN KEY (examination_id) REFERENCES examinations(id) ON DELETE CASCADE,
    CONSTRAINT fk_es_class FOREIGN KEY (class_id) REFERENCES school_classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_es_subj FOREIGN KEY (subject_id) REFERENCES academic_subjects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_marks (
    id VARCHAR(36) PRIMARY KEY,
    exam_schedule_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    marks_obtained DECIMAL(5,2) NOT NULL,
    grade VARCHAR(10),
    is_absent BOOLEAN NOT NULL DEFAULT FALSE,
    remarks VARCHAR(255),
    entered_by_user_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_em_sched FOREIGN KEY (exam_schedule_id) REFERENCES exam_schedules(id) ON DELETE CASCADE,
    CONSTRAINT fk_em_stu FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_em_user FOREIGN KEY (entered_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_sched_student (exam_schedule_id, student_id)
);

CREATE TABLE IF NOT EXISTS grading_scales (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    name VARCHAR(50) NOT NULL, -- e.g. "Standard 10-Point GPA"
    grade VARCHAR(10) NOT NULL, -- "A+", "A", "B+", etc.
    min_percentage DECIMAL(5,2) NOT NULL,
    max_percentage DECIMAL(5,2) NOT NULL,
    grade_point DECIMAL(3,1) NOT NULL,
    description VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_gs_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- ============================================================================
-- 9. FEES & FINANCIAL OPERATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS fee_structures (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    class_id VARCHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL, -- e.g. "Grade 10 Annual Comprehensive Fee"
    total_amount DECIMAL(12,2) NOT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fs_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_fs_ay FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
    CONSTRAINT fk_fs_class FOREIGN KEY (class_id) REFERENCES school_classes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS fee_heads (
    id VARCHAR(36) PRIMARY KEY,
    fee_structure_id VARCHAR(36) NOT NULL,
    title VARCHAR(100) NOT NULL, -- "Tuition Fee", "Lab Fee", "Library & Sports Fee", "Transport"
    amount DECIMAL(12,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fh_fs FOREIGN KEY (fee_structure_id) REFERENCES fee_structures(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS invoices (
    id VARCHAR(36) PRIMARY KEY,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    student_id VARCHAR(36) NOT NULL,
    fee_structure_id VARCHAR(36) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    late_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12,2) NOT NULL,
    paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    balance_amount DECIMAL(12,2) NOT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, PARTIALLY_PAID, PAID, OVERDUE, CANCELLED
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_inv_stu FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_inv_fs FOREIGN KEY (fee_structure_id) REFERENCES fee_structures(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(36) PRIMARY KEY,
    receipt_number VARCHAR(50) NOT NULL UNIQUE,
    invoice_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    payer_user_id VARCHAR(36), -- Parent who paid
    amount DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'ONLINE_CARD', -- ONLINE_CARD, UPI, NET_BANKING, CASH, CHEQUE
    transaction_reference VARCHAR(100) NOT NULL UNIQUE, -- Idempotency key from payment gateway
    status VARCHAR(30) NOT NULL DEFAULT 'SUCCESS', -- INITIATED, SUCCESS, FAILED, REFUNDED
    reconciled BOOLEAN NOT NULL DEFAULT TRUE,
    payment_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pay_inv FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    CONSTRAINT fk_pay_stu FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_pay_payer FOREIGN KEY (payer_user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================================
-- 10. HR & PAYROLL
-- ============================================================================

CREATE TABLE IF NOT EXISTS payroll_structures (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    designation VARCHAR(100) NOT NULL,
    basic_pay DECIMAL(10,2) NOT NULL,
    house_rent_allowance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    transport_allowance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    medical_allowance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    provident_fund_deduction DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tax_deduction DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ps_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS salary_slips (
    id VARCHAR(36) PRIMARY KEY,
    staff_member_id VARCHAR(36) NOT NULL,
    payroll_month VARCHAR(20) NOT NULL, -- e.g. "2026-10"
    basic_pay DECIMAL(10,2) NOT NULL,
    total_allowances DECIMAL(10,2) NOT NULL,
    total_deductions DECIMAL(10,2) NOT NULL,
    net_salary DECIMAL(10,2) NOT NULL,
    payment_status VARCHAR(30) NOT NULL DEFAULT 'PAID', -- PENDING, APPROVED, PAID
    payment_date DATE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ss_staff FOREIGN KEY (staff_member_id) REFERENCES staff_members(id) ON DELETE CASCADE,
    UNIQUE KEY uq_staff_month (staff_member_id, payroll_month)
);

-- ============================================================================
-- 11. CAMPUS OPERATIONS (LIBRARY, TRANSPORT, INVENTORY)
-- ============================================================================

CREATE TABLE IF NOT EXISTS library_books (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    isbn VARCHAR(30) NOT NULL,
    title VARCHAR(200) NOT NULL,
    author VARCHAR(150) NOT NULL,
    publisher VARCHAR(150),
    category VARCHAR(100) NOT NULL DEFAULT 'GENERAL',
    total_copies INT NOT NULL DEFAULT 1,
    available_copies INT NOT NULL DEFAULT 1,
    shelf_location VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lb_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS book_circulations (
    id VARCHAR(36) PRIMARY KEY,
    book_id VARCHAR(36) NOT NULL,
    borrower_user_id VARCHAR(36) NOT NULL,
    borrow_date DATE NOT NULL,
    due_date DATE NOT NULL,
    return_date DATE,
    fine_amount DECIMAL(8,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'BORROWED', -- BORROWED, RETURNED, OVERDUE, LOST
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bc_book FOREIGN KEY (book_id) REFERENCES library_books(id) ON DELETE CASCADE,
    CONSTRAINT fk_bc_user FOREIGN KEY (borrower_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transport_routes (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    route_name VARCHAR(100) NOT NULL, -- e.g. "Route 4 - North Suburbs"
    route_code VARCHAR(30) NOT NULL,
    start_location VARCHAR(150) NOT NULL,
    end_location VARCHAR(150) NOT NULL,
    fare DECIMAL(8,2) NOT NULL DEFAULT 120.00,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tr_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transport_vehicles (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    registration_number VARCHAR(50) NOT NULL UNIQUE,
    vehicle_model VARCHAR(100) NOT NULL,
    capacity INT NOT NULL DEFAULT 35,
    driver_name VARCHAR(100) NOT NULL,
    driver_phone VARCHAR(30) NOT NULL,
    gps_tracking_id VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'OPERATIONAL',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tv_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    item_name VARCHAR(150) NOT NULL, -- e.g. "Chemistry Microscope Model X"
    item_code VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL DEFAULT 'EQUIPMENT', -- EQUIPMENT, FURNITURE, CONSUMABLE, IT
    quantity INT NOT NULL DEFAULT 1,
    unit VARCHAR(30) NOT NULL DEFAULT 'PIECES',
    unit_cost DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    location VARCHAR(100),
    status VARCHAR(30) NOT NULL DEFAULT 'IN_STOCK',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inv_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS clinic_visits (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL,
    visit_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    symptoms TEXT NOT NULL,
    treatment_given TEXT NOT NULL,
    doctor_nurse_name VARCHAR(100) NOT NULL,
    parent_notified BOOLEAN NOT NULL DEFAULT FALSE,
    restricted_access BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cln_stu FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

