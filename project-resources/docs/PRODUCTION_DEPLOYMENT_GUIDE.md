# CampusConnect School ERP — Production Deployment Guide

> **Notice:** This guide documents how to deploy CampusConnect **only after explicit project owner approval** on a target Linux/cloud server. Do **not** include real secrets in repository files.

---

## 1. Hosting & Infrastructure Requirements

| Component | Recommended Minimum (Small/Medium School) | Notes |
| :--- | :--- | :--- |
| **OS / Compute** | Ubuntu 24.04 LTS / Debian 12 (4 vCPU, 8 GB RAM) | Docker Engine 24+ and Docker Compose v2 |
| **Storage** | 50 GB+ SSD (with automated snapshot backups) | Stores MySQL data, Redis AOF, and logs |
| **Network / Firewall** | Allow inbound TCP `80` and `443` only | Keep `3306`, `3307`, `6379`, `8000`, `8081` closed externally |
| **Domain & DNS** | Registered domain (`erp.yourdomain.example`) | `A` / `AAAA` DNS record pointing to server public IP |
| **TLS Certificates** | CA-signed certificate (Let's Encrypt / ACM / Cloudflare) | Mounted into `./project-resources/nginx/ssl/` as `fullchain.pem` and `privkey.pem` |

---

## 2. Step-by-Step Deployment Procedure

### Step 1: Prepare the Server & Repository
1. Install Docker Engine and the Docker Compose plugin on the target host.
2. Clone or copy the repository to the host (e.g., `/opt/campusconnect`).
3. Ensure `.env.production` is never committed to Git (`.gitignore` already excludes it).

### Step 2: Configure Production Environment & Secrets
Follow `PRODUCTION_ENVIRONMENT_SETUP.md` to copy `.env.production.example` to `.env.production` and populate all `<REPLACE_WITH_...>` placeholders with newly generated secrets.

### Step 3: Configure Your Domain & TLS Certificates
1. Point your domain's DNS `A` record (`erp.yourdomain.example`) to your server IP.
2. Update `server_name _;` in `frontend/nginx.production.conf` to `server_name erp.yourdomain.example;`.
3. Obtain TLS certificates (for example via Certbot on the host after opening ports 80/443, or copy your existing CA files) and place them at:
   - `./project-resources/nginx/ssl/fullchain.pem`
   - `./project-resources/nginx/ssl/privkey.pem`
4. Lock private key permissions:
   ```bash
   chmod 600 ./project-resources/nginx/ssl/privkey.pem
   chmod 644 ./project-resources/nginx/ssl/fullchain.pem
   ```

### Step 4: Build Production Images (Zero Localhost Leakage)
`frontend/Dockerfile` builds Vite with `VITE_API_URL=/api/v1` and excludes local `.env` files via `frontend/.dockerignore`.
```bash
docker compose --env-file .env.production -f docker-compose.production.yml build
```

### Step 5: Restore/Migrate Database (If Migrating Existing Staging Data)
If transferring an existing database snapshot cleanly before user cutover:
```bash
# Start MySQL and Redis first on internal network
docker compose --env-file .env.production -f docker-compose.production.yml up -d mysql redis
# Wait for healthy status, then import verified dump (see PRODUCTION_DATABASE_BACKUP_AND_RESTORE.md)
```
Spring Boot Flyway migrations (`V1`, `V2`, `V3`) validate automatically on startup, and Hibernate runs strictly in `validate` mode.

### Step 6: Start Production Services
```bash
docker compose --env-file .env.production -f docker-compose.production.yml up -d
```

### Step 7: Verify Application Health & Logs
```bash
# Check container states and healthchecks
docker compose --env-file .env.production -f docker-compose.production.yml ps

# Check FastAPI health through HTTPS reverse proxy
curl -fsS https://erp.yourdomain.example/api/v1/health

# Check Spring Boot actuator health through internal proxy route
curl -fsS https://erp.yourdomain.example/spring/actuator/health

# Tail logs (verify no startup exceptions or leaked credentials)
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=100
```

---

## 3. Manual Actions Required at Future Cutover
1. Select hosting provider & provision VM/containers.
2. Register/configure production domain DNS.
3. Generate real `.env.production` secrets (do not reuse local dev keys).
4. Issue and mount real CA TLS certificates into `./project-resources/nginx/ssl/`.
5. Configure automated off-host MySQL backups (`cron` / cloud snapshot).
