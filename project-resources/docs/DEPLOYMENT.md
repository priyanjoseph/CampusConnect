# NUVOX Smart School Management ERP — Production Deployment Guide

## 1. Executive Summary & Topology

NUVOX is engineered as a cloud-native, multi-tier, AI-powered Enterprise School ERP. The platform follows a decoupled, resilient micro-services/modular monolith hybrid topology separating high-throughput core relational workflows (Java 21 Spring Boot) from intensive cognitive processing pipelines (Python FastAPI AI Microservice), delivered through an optimized Single Page Application (React 19 + TypeScript + Vite + Nginx).

```mermaid
flowchart TD
    subgraph Client Tier
        Browser["Enterprise Client Browsers\n(Super Admin, Principal, Teacher, Parent, Accountant)"]
    end

    subgraph Edge & Ingress Tier
        CF["AWS CloudFront CDN\n(Edge Caching, TLS 1.3, DDoS Shield)"]
        ALB["AWS Application Load Balancer\n(Path-Based Routing & WAF)"]
    end

    subgraph Service Tier - AWS ECS Fargate
        FE["Frontend Container\nNginx 1.25 Alpine (React 19 SPA)"]
        SB["Core ERP Backend\nJava 21 Spring Boot 3\n(Port 8081 / ZGC)"]
        FA["AI Intelligence Service\nPython 3.11 FastAPI\n(Port 8000 / Uvicorn)"]
    end

    subgraph Data & Storage Tier
        DB[("Amazon Aurora MySQL 8.0\nMulti-AZ Cluster + Read Replicas")]
        Cache[("Amazon ElastiCache Redis 7.2\nCluster Mode + Auto-Failover")]
        S3["Amazon S3 + KMS Encryption\n(Documents, OCR Inputs, Invoices, Backups)"]
    end

    Browser --> CF
    Browser --> ALB
    CF --> FE
    ALB -->|/api/*| FA
    ALB -->|/spring/*| SB
    ALB -->|/*| FE
    SB --> DB
    SB --> Cache
    FA --> DB
    FA --> Cache
    FA --> S3
    SB --> S3
```

---

## 2. Local Container Orchestration (Docker Compose)

For developer environments, multi-service testing, and staging nodes, NUVOX provides a unified multi-container definition via `docker-compose.yml`.

### 2.1 Prerequisites
- Docker Engine version 24.0+
- Docker Compose v2.20+
- Minimum 8 GB Host RAM, 4 CPU cores
- Port availability: 3306 (MySQL), 6379 (Redis), 8000 (FastAPI), 8081 (Spring Boot), 5173 (Frontend/Nginx)

### 2.2 Instant Spin-Up Commands

```bash
# 1. Clone or navigate to the project root
cd /path/to/nuvox-erp

# 2. Build and launch all 5 services in detached mode
docker compose up --build -d

# 3. Check health and lifecycle status
docker compose ps

# 4. Stream aggregated logs across the cluster
docker compose logs -f

# 5. Stop and preserve persistent volumes
docker compose down

# 6. Full purge (including databases and caches)
docker compose down -v
```

### 2.3 Exposed Ports & Endpoints
| Service | Container Name | Host Port | Protocol | Purpose |
|---|---|---|---|---|
| **Frontend UI** | `nuvox-frontend` | `5173` (HTTP) | Nginx Reverse Proxy | Production React SPA, routes `/api/` to FastAPI & `/spring/` to Spring |
| **FastAPI AI** | `nuvox-backend-api` | `8000` (HTTP) | Uvicorn ASGI | AI Assistant, Early-Warning, OCR, Reports, Auth, Approvals, Communication |
| **Spring Boot Core** | `nuvox-backend-spring` | `8081` (HTTP) | Tomcat / Spring Web | Relational Core ERP, Flyway Migrations, Enterprise Approvals & Academic Workflows |
| **MySQL 8.0** | `nuvox-mysql` | `3306` (TCP) | MySQL Native | Primary ACID relational database with persistent volume `mysql_data` |
| **Redis 7.2** | `nuvox-redis` | `6379` (TCP) | Redis Protocol | Session caching, distributed rate limiting, and pub/sub queues |

---

## 3. Production Cloud Architecture (AWS Enterprise Tier)

### 3.1 Network Topology & VPC Isolation
```
VPC: 10.0.0.0/16 (3 Availability Zones)
├── Public Subnets (10.0.1.0/24, 10.0.2.0/24, 10.0.3.0/24)
│   ├── Internet Gateway (IGW)
│   ├── AWS Application Load Balancer (ALB)
│   └── NAT Gateways (1 per AZ for redundant egress)
│
├── Application Subnets - Private (10.0.10.0/24, 10.0.20.0/24, 10.0.30.0/24)
│   ├── ECS Fargate Service: nuvox-frontend (2-8 tasks)
│   ├── ECS Fargate Service: nuvox-backend-spring (4-16 tasks)
│   └── ECS Fargate Service: nuvox-backend-fastapi (4-12 tasks)
│
└── Database Subnets - Private Isolated (10.0.100.0/24, 10.0.101.0/24, 10.0.102.0/24)
    ├── Aurora MySQL Multi-AZ Cluster (Writer + 2 Readers)
    └── ElastiCache Redis Cluster (Multi-AZ with Auto-Failover)
```

### 3.2 Compute Specifications & Sizing
- **Java Spring Boot Task**:
  - vCPU: 2.0, Memory: 4.0 GB
  - JVM Flags: `-XX:+UseZGC -XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError`
  - Healthcheck: HTTP `GET /actuator/health` on port 8081 (Timeout: 5s, Interval: 15s)
- **FastAPI AI Microservice Task**:
  - vCPU: 2.0, Memory: 4.0 GB
  - Process Worker: Gunicorn with Uvicorn workers (`gunicorn backend.app.main:app -w 4 -k uvicorn.workers.UvicornWorker`)
  - Healthcheck: HTTP `GET /api/v1/health` on port 8000 (Timeout: 5s, Interval: 15s)
- **Frontend Nginx Task**:
  - vCPU: 0.5, Memory: 1.0 GB
  - Static file gzip compression enabled, HTTP/2 termination, client-side route fallback to `index.html`.

### 3.3 Database & Storage Setup
1. **Amazon Aurora MySQL 8.0**:
   - Instance Class: `db.r6g.xlarge` (32 GB RAM, 4 vCPU)
   - Multi-AZ Deployment with automated replication across 3 AZs.
   - Storage Autoscaling up to 64 TB.
   - Automated Flyway migrations running in a dedicated pre-flight ECS task before traffic cutover.
2. **Amazon ElastiCache for Redis**:
   - Engine: Redis 7.2 with Cluster Mode disabled (Primary + 2 Replicas).
   - In-transit encryption (TLS) and at-rest AES-256 encryption.
3. **Amazon S3**:
   - Dedicated bucket: `nuvox-enterprise-storage-prod` with SSE-KMS encryption.
   - CORS policy configured for secure presigned URL uploads of admission documents and report cards.

---

## 4. Secret & Configuration Management

All sensitive parameters are decoupled from container images and provisioned at runtime through **AWS Systems Manager Parameter Store** or **AWS Secrets Manager**.

| Environment Variable | Source | Example Production Value |
|---|---|---|
| `DATABASE_URL` | Secrets Manager | `mysql+pymysql://nuvox_app:<DB_PASSWORD>@aurora-cluster.prod.internal:3306/nuvox_erp?charset=utf8mb4` |
| `SPRING_DATASOURCE_URL` | Secrets Manager | `jdbc:mysql://aurora-cluster.prod.internal:3306/nuvox_erp?useSSL=true&requireSSL=true` |
| `SPRING_DATASOURCE_USERNAME` | Secrets Manager | `nuvox_spring_app` |
| `SPRING_DATASOURCE_PASSWORD` | Secrets Manager | `[Retrieved from /nuvox/prod/db/spring_password]` |
| `SECRET_KEY` | Secrets Manager | `[256-bit cryptographically secure hex key]` |
| `REDIS_URL` | Parameter Store | `rediss://:TOKEN@redis-cluster.prod.internal:6379/0` |
| `OPENAI_API_KEY` | Secrets Manager | `sk-prod-...` (Configurable AI engine provider) |
| `ENVIRONMENT` | Parameter Store | `production` |

---

## 5. Zero-Downtime Blue/Green Deployment Workflow

NUVOX utilizes AWS CodePipeline and AWS CodeDeploy for automated Blue/Green deployments across ECS services:

```mermaid
sequenceDiagram
    autonumber
    participant Git as GitHub Main Branch
    participant Build as AWS CodeBuild
    participant ECR as Amazon ECR
    participant Deploy as AWS CodeDeploy
    participant Green as Green ECS Target Group
    participant ALB as Application Load Balancer
    participant Blue as Blue ECS Target Group (Old)

    Git->>Build: Push Tagged Release (v3.0.0)
    Build->>Build: Run JUnit 5 (23 tests), Pytest (35 tests), Vite build
    Build->>ECR: Push Docker Images (SHA + tag)
    Build->>Deploy: Trigger Blue/Green ECS Deployment
    Deploy->>Green: Spin up new Task Definition
    Deploy->>Green: Execute synthetic health checks (/health)
    Deploy->>ALB: Shift 10% test traffic to Green
    Deploy->>ALB: Evaluate CloudWatch error rate alarm (5 mins)
    Deploy->>ALB: Shift 100% production traffic to Green
    Deploy->>Blue: Drain active connections (180s)
    Deploy->>Blue: Terminate old tasks
```

---

## 6. Disaster Recovery & Backup Strategy

- **RPO (Recovery Point Objective)**: < 5 minutes via continuous Aurora transaction log archiving.
- **RTO (Recovery Time Objective)**: < 15 minutes via automated cross-region Aurora snapshot replication to secondary AWS region (`us-west-2`).
- **Database Backup Schedule**:
  - Automated continuous snapshots retained for 35 days.
  - Nightly cold exports to immutable S3 Glacier Vault with Object Lock (WORM compliance for school regulatory data).
- **Rollback Procedure**:
  - If post-deployment anomalies arise, AWS CodeDeploy triggers automatic one-click traffic rollback to the previous task set within 60 seconds.
  - Flyway migration scripts maintain backward compatibility (zero-destructive alterations during major minor versions).

---

## 7. Monitoring, Auditing & Observability

- **Centralized Logging**: All stdout/stderr logs from containers are shipped via AWS FireLens (FluentBit) to Amazon CloudWatch Logs and OpenSearch.
- **Distributed Tracing**: AWS X-Ray and OpenTelemetry interceptors trace HTTP requests across React -> FastAPI -> Spring Boot -> MySQL -> Redis.
- **Prometheus & Grafana**:
  - Spring Boot Actuator metrics (`/actuator/prometheus`)
  - FastAPI metrics (Request rate, latency p95/p99, error rate)
  - Redis memory fragmentation and hit ratio
  - MySQL active threads, query latency, and slow query logs
- **Audit Trails**: Every administrative action, role assignment, grade submission, fee concession, and approval decision is immutably logged into `audit_logs` table with actor ID, IP address, timestamp, and delta payload.

