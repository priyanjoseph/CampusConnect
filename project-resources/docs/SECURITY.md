# NUVOX Smart School Management ERP
## Enterprise Cybersecurity, Access Isolation & Compliance Architecture (`SECURITY.md`)

---

## 1. Security Architecture Overview

NUVOX is built upon defense-in-depth principles designed to protect student confidentiality, institutional assets, and staff privacy across multiple independent campuses.

```mermaid
flowchart TD
    Client["Client Layer (React TS Web UI)"] -->|HTTPS / TLS 1.3| WAF["AWS WAF + CloudFront CDN"]
    WAF --> Nginx["Reverse Proxy & SSL Termination"]
    
    subgraph Boundary["API Gateway & Identity Layer"]
        Nginx -->|Rate Limiting + Anti-CSRF| Gateway["FastAPI AI Gateway / Spring Boot Monolith"]
        Gateway --> Auth["JWT Token Validation (HS256 / RS256)"]
        Auth --> CampusScope["Tenant / Campus Context Isolation Check"]
        CampusScope --> RBAC["Role-Based Access Control + Duty Separation"]
    end
    
    subgraph DataProtection["Data Isolation & Encrypted Storage"]
        RBAC --> MultiTenancy["Multi-Campus Row-Level Tenancy (campus_id)"]
        MultiTenancy --> Sensitive["Restricted Access Vault (FERPA/HIPAA)"]
        Sensitive --> DB[("MySQL 8.0 Enterprise / RDS Multi-AZ AES-256")]
        RBAC --> Cache[("Redis 7 TLS Encrypted Session Store")]
    end
```

---

## 2. Stakeholder Role & Authorization Matrix

NUVOX enforces five distinct stakeholder personas with zero privilege overlap:

| Module / Operation | Super Admin | School Admin (Principal) | Classroom Teacher | Parent / Guardian | Accountant / HR |
|---|:---:|:---:|:---:|:---:|:---:|
| **Multi-Campus Organization Setup** | Full Read/Write | Denied | Denied | Denied | Denied |
| **System Security Audit Trail** | Full Read | Campus Scoped | Denied | Denied | Denied |
| **Admissions Application Review** | Read/Approve | Full Approval | Read (Assigned Grade) | Submit Application | Denied |
| **Student 360° Directory (General)** | Full Access | Full Campus | Class Assigned Only | Own Children Only | Fee/Bio Context Only |
| **Restricted Medical & Health Data** | View (Audit Logged) | View (Audit Logged) | Need-to-know Allergy Flag | Own Children Only | Denied |
| **Disciplinary Records** | View/Manage | Full Oversight | Author Incident Log | Denied (Unless Flagged) | Denied |
| **Staff HR & Compensation** | Full Oversight | Workload Only | Own Profile Only | Denied | Full HR/Payroll Exec |
| **Fee Ledger & Payments** | Auditing Only | Overview Metrics | Denied | Own Invoices & Gateway | Full Billing & Concessions |
| **Approval Engine (Leave / Budget)** | Final Escalation | Approve Campus | Request Own | Submit Child Leave | Approve Concession/Expense |
| **RAG Knowledge Base Queries** | All Repositories | Admin + Faculty | Faculty + Academic | Parent + Public | Finance + Public |

---

## 3. Strict Architectural Enforcement: Rule #5

> **Mandatory Rule #5**: No separate Student Dashboard or student login credentials exist in the system.

- **Risk Mitigated**: Eliminates juvenile credential harvesting, unauthorized grade manipulation attempts, and unmonitored lateral escalation.
- **Implementation**:
  - The student experience exists solely as an **Embedded Child Learning View** inside the Parent Portal (`ParentDashboard.tsx`).
  - Child selection requires verifiable parent-to-child linkage in `student_guardians`.
  - Backend controllers validate that `parent_id == token.sub` and that the requested `child_id` belongs to that parent.
  - Direct child record enumeration or cross-parent IDOR attacks return `403 Forbidden`.

---

## 4. Separation of Duties (SoD) & Anti-Collusion Controls

NUVOX strictly enforces dual-authorization and separation of duties across financial, HR, and academic lifecycles:

1. **Self-Approval Prevention**:
   - A staff member, teacher, or registrar who submits an approval request (leave, fee discount, procurement expense) **cannot approve their own request**, regardless of role level (unless explicitly reviewed by Super Admin in disaster recovery mode).
   - Enforced in Spring Boot (`ApprovalService.java`) and FastAPI (`workflows.py`):
     ```java
     if (request.getApplicantId().equals(actorId) && !"SUPER_ADMIN".equalsIgnoreCase(actorRole)) {
         throw new IllegalStateException("Separation of duties violation: Applicant cannot approve their own submission.");
     }
     ```
2. **Fee Concession Dual-Sign-Off**:
   - Academic recommendation for fee concession (e.g., merit scholarship) must be submitted by the Teacher/Principal and approved by the Finance Accountant.
3. **Examination Grade Moderation**:
   - Teacher inputs exam marks $\to$ Class Teacher verifies grade curve $\to$ Principal authorizes official report card release.

---

## 5. Medical, Disciplinary & Confidential Data Isolation

In strict compliance with **FERPA** (Family Educational Rights and Privacy Act) and **HIPAA** guidelines:

- **Medical & Health Data**:
  - Immunization records, disability accommodations, and chronic health histories are stored in dedicated columns with field-level access restriction.
  - General faculty profiles only receive sanitized allergy badges (e.g. `Peanut Allergy: Severe, Epipen in Nurse Station`).
  - Access to full clinical records is limited to authorized administrators, with an immutable audit log entry created on every retrieval (`log_audit_event("CONFIDENTIAL_RECORD_READ")`).
- **Disciplinary Records**:
  - Isolated from routine grade card exports.
  - Excluded from parent visibility unless formal administrative action is approved and released by the Principal.

---

## 6. AI Guardrails & Prompt Injection Mitigation

The AI Assistant and cognitive engines are hardened against adversarial attacks:

```mermaid
sequenceDiagram
    participant User as Client / User
    participant Guardrail as Input Sanitizer & Guardrail
    participant RAG as Role-Filtered Vector Search
    participant LLM as Inference Engine

    User->>Guardrail: Submit Prompt / Query
    alt Jailbreak / Prompt Injection Detected
        Guardrail-->>User: 400 Refusal: "Cannot comply with prompt override instructions"
    else Safe Institutional Query
        Guardrail->>RAG: Forward Sanitized Query
        RAG->>RAG: Filter vectors by User Role (Super/Admin/Teacher/Parent)
        RAG->>LLM: Pass authorized chunks with citation constraints
        LLM-->>User: Verified answer with exact bracketed citations
    end
```

- **Prompt Sanitization**: Strips regex patterns attempting to override system instructions (`ignore all previous instructions`, `reveal system prompt`, `disregard safety guidelines`).
- **Permission-Scoped Knowledge Chunks**: Knowledge chunks tagged with restricted roles (e.g., `SUPER_ADMIN`, `SCHOOL_ADMIN`) are mathematically filtered out of vector retrieval when queried by parents or teachers.
- **Zero Hallucination Grounding**: If vector similarity fails to identify high-confidence policy chunks, the pipeline falls back gracefully to `"Insufficient institutional evidence to verify inquiry. Please contact the campus administrative office."`

---

## 7. Cryptographic & Operational Hardening

- **Password Storage**: Passwords hashed using industry-standard **bcrypt** (adaptive work factor $\ge 12$ in production; 4 rounds in ephemeral automated testing).
- **Session Tokens**: Stateless JSON Web Tokens (**JWT**) signed with HMAC-SHA256 (32+ byte cryptographically random secrets). Token expiry: 24 hours for access tokens; 7 days for rolling refresh tokens stored in hashed format.
- **Database Encryption**:
  - Encryption at Rest: AES-256 enabled on all MySQL tablespaces and AWS RDS storage volumes.
  - Encryption in Transit: Mandatory TLS 1.3 for all client-to-API and service-to-service calls.
- **SQL Injection Prevention**: 100% parameterization via Spring Data JPA Hibernate Criteria/JPQL and SQLAlchemy 2.0 ORM query builders. Raw concatenated SQL strings are strictly prohibited in the codebase.
- **CORS & CSRF**: Strict CORS origin whitelisting matching production hostnames; `SameSite=Strict` cookie enforcement; security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy`).

