-- =========================================================================
-- NUVOX SMART SCHOOL ERP - MIGRATION V3
-- PHASE 3: ADVANCED ENTERPRISE WORKFLOWS, AI INTELLIGENCE & COMMUNICATION
-- =========================================================================

-- 1. Approval Workflows Engine
CREATE TABLE IF NOT EXISTS approval_requests (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    workflow_type VARCHAR(50) NOT NULL, -- ADMISSION, LEAVE, CONCESSION, REFUND, EXPENSE, PAYROLL, RESULT
    entity_id VARCHAR(36) NOT NULL,
    entity_title VARCHAR(255) NOT NULL,
    applicant_id VARCHAR(36) NOT NULL,
    applicant_name VARCHAR(100) NOT NULL,
    current_stage INT NOT NULL DEFAULT 1,
    total_stages INT NOT NULL DEFAULT 1,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, ESCALATED
    approver_role VARCHAR(50) NOT NULL, -- PRINCIPAL, SCHOOL_ADMIN, ACCOUNTANT, SUPER_ADMIN
    assigned_approver_id VARCHAR(36),
    rejection_reason TEXT,
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_appr_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE INDEX idx_appr_campus_status ON approval_requests(campus_id, status);
CREATE INDEX idx_appr_type ON approval_requests(workflow_type);

-- 2. Communication & Announcements
CREATE TABLE IF NOT EXISTS school_announcements (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    target_role VARCHAR(50) NOT NULL DEFAULT 'ALL', -- ALL, TEACHER, PARENT, STAFF
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- NORMAL, IMPORTANT, URGENT
    published_by VARCHAR(100) NOT NULL,
    published_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ann_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS direct_messages (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    sender_id VARCHAR(36) NOT NULL,
    sender_name VARCHAR(100) NOT NULL,
    sender_role VARCHAR(50) NOT NULL,
    recipient_id VARCHAR(36) NOT NULL,
    recipient_name VARCHAR(100) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    student_id VARCHAR(36), -- Optional context for parent-teacher message
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_msg_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE INDEX idx_msg_recipient ON direct_messages(recipient_id, is_read);

-- 3. Fee Concessions, Scholarships & Institutional Expenses
CREATE TABLE IF NOT EXISTS fee_concessions (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    concession_type VARCHAR(50) NOT NULL, -- MERIT, NEED_BASED, SIBLING, STAFF_CHILD
    discount_pct DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    amount_capped DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    academic_year_id VARCHAR(36) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'APPROVED',
    approved_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_conc_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_conc_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS expense_records (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    category VARCHAR(100) NOT NULL, -- INFRASTRUCTURE, UTILITIES, LAB_SUPPLIES, MAINTENANCE, EVENTS
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    incurred_date DATE NOT NULL,
    payment_mode VARCHAR(50) NOT NULL DEFAULT 'BANK_TRANSFER',
    status VARCHAR(50) NOT NULL DEFAULT 'APPROVED',
    approved_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_exp_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

-- 4. AI Early Warning Indicators & Interventions
CREATE TABLE IF NOT EXISTS academic_risk_indicators (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    class_grade VARCHAR(50) NOT NULL,
    risk_level VARCHAR(20) NOT NULL, -- LOW, MODERATE, HIGH, CRITICAL
    risk_score INT NOT NULL, -- 0 to 100
    primary_factors JSON NOT NULL, -- e.g. ["Attendance dropped to 68%", "Math test score decline"]
    suggested_action TEXT NOT NULL,
    evaluated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ari_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_ari_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS academic_interventions (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL,
    assigned_by_id VARCHAR(36) NOT NULL,
    assigned_by_name VARCHAR(100) NOT NULL,
    intervention_type VARCHAR(100) NOT NULL, -- REMEDIAL_TUTORING, PARENT_CONFERENCE, COUNSELING, STUDY_PLAN
    target_subject VARCHAR(100),
    notes TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, COMPLETED, CANCELLED
    outcome_review TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ai_int_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE,
    CONSTRAINT fk_ai_int_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 5. RAG AI Knowledge Base & Document Chunks
CREATE TABLE IF NOT EXISTS ai_documents (
    id VARCHAR(36) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL, -- POLICY, CIRCULAR, SYLLABUS, HANDBOOK, OPERATIONAL_GUIDE
    target_role VARCHAR(50) NOT NULL DEFAULT 'ALL',
    file_name VARCHAR(255) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    is_indexed BOOLEAN NOT NULL DEFAULT FALSE,
    indexed_chunks_count INT NOT NULL DEFAULT 0,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_aidoc_campus FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_document_chunks (
    id VARCHAR(36) PRIMARY KEY,
    document_id VARCHAR(36) NOT NULL,
    chunk_index INT NOT NULL,
    content_text TEXT NOT NULL,
    metadata_json JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chunk_doc FOREIGN KEY (document_id) REFERENCES ai_documents(id) ON DELETE CASCADE
);

-- 6. AI Usage & Monitoring Logs
CREATE TABLE IF NOT EXISTS ai_usage_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    campus_id VARCHAR(36),
    user_id VARCHAR(36),
    feature VARCHAR(50) NOT NULL, -- RAG_ASSISTANT, EARLY_WARNING, OCR_PARSER, PREDICTOR
    model_name VARCHAR(100) NOT NULL,
    prompt_tokens INT DEFAULT 0,
    completion_tokens INT DEFAULT 0,
    latency_ms INT NOT NULL,
    status VARCHAR(20) NOT NULL, -- SUCCESS, ERROR, RATE_LIMITED
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

