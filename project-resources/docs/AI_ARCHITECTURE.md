# NUVOX Smart School Management ERP
## Cognitive AI Architecture, RAG Pipelines & Predictive Intelligence (`AI_ARCHITECTURE.md`)

---

## 1. Cognitive Architecture Overview

NUVOX integrates a purpose-built, privacy-first Python FastAPI cognitive microservice alongside the Java Spring Boot enterprise core monolith. The AI subsystem operates across four pillars:

```mermaid
flowchart TD
    User["Stakeholder User (Admin, Teacher, Parent)"] --> Gate["FastAPI Cognitive Engine (/api/v1/ai)"]
    
    subgraph Pillar1["1. RAG Policy Assistant"]
        Gate --> RAG["Permission-Aware RAG Pipeline"]
        RAG --> Chunks[("Institutional Policy Corpus")]
        RAG --> Citations["Exact Verified Citations [Source: Section X]"]
    end
    
    subgraph Pillar2["2. Explainable Early Warning"]
        Gate --> EWS["Early Warning Risk Engine"]
        EWS --> Indicators["Multi-Factor Scoring (0-100)"]
        Indicators --> Actions["1-Click Remedial Interventions"]
    end

    subgraph Pillar3["3. OCR Document Intelligence"]
        Gate --> OCR["OCR Field Extraction"]
        OCR --> Confidence["Confidence Rating %"]
        Confidence --> HITL["Human-in-the-Loop Verification Desk"]
    end

    subgraph Pillar4["4. Predictive Analytics"]
        Gate --> Forecast["Time-Series Forecasting Models"]
        Forecast --> AdmForecast["Admissions Intake & Grade Capacity"]
        Forecast --> FinForecast["90-Day Cash Flow & Dues Default Risk"]
    end
```

---

## 2. Pillar 1: Permission-Aware RAG School Assistant

### Ingestion & Chunking
- **Corpus Ingestion**: Institutional handbooks, grading standards, campus safety bylaws, and fee concession schedules are parsed into semantically coherent chunks (250–500 tokens).
- **Metadata Tagging**: Each chunk is indexed with:
  - `doc_title`: Institutional document name (e.g., `Tuition Fee & Concession Bylaws`).
  - `section`: Precise section header (e.g., `Section 5.4: Payment Deadlines & Sibling Discount`).
  - `target_roles`: Access-control list (`ALL`, `SUPER_ADMIN`, `SCHOOL_ADMIN`, `TEACHER`, `PARENT`).

### Role-Scoped Retrieval Pipeline
```python
def retrieve_scoped_chunks(query: str, user_roles: List[str]) -> List[DocumentChunk]:
    # 1. Access Control Filter
    eligible_chunks = [
        chunk for chunk in KNOWLEDGE_BASE
        if "ALL" in chunk.target_roles or any(r in chunk.target_roles for r in user_roles) or "SUPER_ADMIN" in user_roles
    ]
    # 2. Semantic Token Overlap & Cosine Similarity
    scored_chunks = score_similarity(query, eligible_chunks)
    return scored_chunks[:3]
```

### Citation & Fallback Enforcement
- Every AI response must cite its source:
  $$\text{Citation Format: } [\text{Source: } \text{Document Title} \text{ (\S Section)}]$$
- If cosine similarity fails to exceed threshold ($0.65$), the model refuses speculative generation and outputs an authoritative fallback:
  > *"I searched the authorized NUVOX institutional documentation repository, but could not find sufficient verified policy records to accurately answer your inquiry. Please consult the School Administration office directly."*

---

## 3. Pillar 2: Explainable Academic Early Warning System

The early warning engine proactively identifies students at risk of academic failure, chronic absenteeism, or behavioral attrition before standard term marks are finalized.

### Scoring Algorithm
The Composite Risk Score ($R \in [0, 100]$) is computed using weighted factor vectors:

$$R = w_a \cdot A_{\text{deficit}} + w_g \cdot G_{\text{decline}} + w_h \cdot H_{\text{missed}} + w_d \cdot D_{\text{infractions}}$$

Where:
- $w_a = 0.35$ (Attendance deficit below standard threshold $75\%$).
- $w_g = 0.35$ (Grade trajectory delta exceeding $-15\%$ term-over-term).
- $w_h = 0.20$ (Homework and LMS assignment submission delinquency).
- $w_d = 0.10$ (Logged disciplinary incidents).

### Risk Classification Thresholds
- **$0 - 29$**: `LOW` risk. Student is performing within expected academic parameters.
- **$30 - 59$**: `MODERATE` risk. Early warning flagged; classroom teacher notified.
- **$60 - 79$**: `HIGH` risk. Academic counselor and parent alignment conference recommended.
- **$80 - 100$**: `CRITICAL` risk. Immediate mandatory remedial intervention assigned.

### Explainability & Interventions
Every risk assessment produces human-readable primary factor badges (e.g., `"Attendance declined to 71.4%"`, `"Homework deficit: 3 consecutive misses"`). Teachers and principals can trigger 1-click structured interventions (`REMEDIAL_TUTORING`, `PARENT_CONFERENCE`, `STUDY_SKILLS_WORKSHOP`) tracked to resolution in the core ERP database.

---

## 4. Pillar 3: OCR & Document Intelligence with Human-in-the-Loop Review

Automates enrollment document verification while maintaining auditability:

```mermaid
sequenceDiagram
    participant User as Applicant / Registrar
    participant OCR as OCR Vision Pipeline
    participant HITL as Human Verification Desk
    participant DB as Core Student 360° DB

    User->>OCR: Upload Document (Birth Cert, Transfer Cert, Health Record)
    OCR->>OCR: Text Detection & Bounding Box Extraction
    OCR->>OCR: Entity Extraction (DOB, Names, Certificate ID)
    OCR->>OCR: Compute Confidence Rating (0.0 to 1.0)
    OCR->>HITL: Render Side-by-Side Review Screen
    alt Document Rejected
        HITL-->>User: Rejection Reason (e.g. Blurry Seal, Name Mismatch)
    else Document Verified & Approved
        HITL->>DB: Commit Verified Fields to Student Profile (ADM-XXXX)
    end
```

- **Confidence Scoring**: Each extracted field receives an individual accuracy probability. If aggregate confidence is $< 0.85$, the document is automatically flagged as `HUMAN_REVIEW_REQUIRED`.
- **Audit Verification Trail**: Every verification records the auditor ID, timestamp, original raw OCR output, and any manually corrected values.

---

## 5. Pillar 4: Predictive Analytics Engine

### Admissions Intake Forecasting
- Employs historical inquiry-to-enrollment conversion models across marketing channels (Web, Referrals, Walk-ins).
- Outputs:
  - Projected application volume for upcoming intake cycle.
  - Recommended seat capacity adjustments per grade cohort.
  - Identification of over-subscribed cohorts.

### Financial Cash Flow & Default Risk Modeling
- Simulates student fee realization over a 90-day forward horizon:
  - Historical payment velocity (on-time vs grace period).
  - Outstanding receivable aging analysis.
  - Forecasted cash collections and favorable/unfavorable budget variances.

---

## 6. Pillar 5: AI Administration, Monitoring & Telemetry

- **Operational Health**: Real-time heartbeat endpoints (`/api/v1/ai/admin/health`) monitoring connection state of vector indices, LLM inference endpoints, and OCR vision engines.
- **Telemetry Dashboard**:
  - Service uptime SLA tracking ($99.9\%+$).
  - Sub-second inference latency tracking (Target: $< 300\text{ ms}$).
  - Redis cache hit ratio tracking for recurring policy inquiries.
  - Monthly Token Consumption & Projected Cost accounting.

