# CampusConnect School ERP — Production Go-Live Checklist

Complete every sign-off gate sequentially when final deployment approval is granted.

---

## Phase A: Pre-Cutover Preparation (Manual Host Steps)
- [ ] Target Linux/cloud VM provisioned with Docker Engine & Compose v2.
- [ ] Domain DNS (`erp.yourdomain.example`) points to host public IP (`dig +short erp.yourdomain.example`).
- [ ] Firewall allows inbound `80/tcp` and `443/tcp` ONLY (`3306`, `3307`, `6379`, `8000`, `8081` blocked).
- [ ] `.env.production` created from `.env.production.example` with newly generated secrets (`chmod 600 .env.production`).
- [ ] Zero `<REPLACE_WITH_...>` placeholders remain in `.env.production`.
- [ ] `frontend/nginx.production.conf` updated with exact production `server_name`.
- [ ] CA-issued TLS certificates placed in `./project-resources/nginx/ssl/fullchain.pem` and `./project-resources/nginx/ssl/privkey.pem`.
- [ ] Pre-cutover verified MySQL backup archived off-host.

## Phase B: Build & Startup
- [ ] `docker compose --env-file .env.production -f docker-compose.production.yml config` parses cleanly.
- [ ] `docker compose --env-file .env.production -f docker-compose.production.yml build` completes cleanly.
- [ ] Confirmed production frontend bundle contains zero `localhost` / `127.0.0.1` API URLs.
- [ ] `docker compose --env-file .env.production -f docker-compose.production.yml up -d` starts all 5 containers (`healthy`).
- [ ] `docker ps` confirms ONLY reverse proxy exposes ports `80` and `443`.

## Phase C: Live Smoke & Security Verification
- [ ] HTTP (`http://erp.yourdomain.example`) redirects `301` to HTTPS (`https://erp.yourdomain.example`).
- [ ] `https://erp.yourdomain.example/api/v1/health` returns `HEALTHY` (`database: CONNECTED`, `redis: CONNECTED`).
- [ ] `https://erp.yourdomain.example/spring/actuator/health` returns `UP`.
- [ ] Public `/docs` and `/openapi.json` return `404` (`ENABLE_API_DOCS=false`).
- [ ] Logins succeed for active roles (`SUPER_ADMIN`, `ADMIN`, `TEACHER`, `STUDENT`, `ACCOUNTANT`) over HTTPS.
- [ ] Decommissioned role logins (`PRINCIPAL`, `PARENT`, `HR`) rejected (`403`).
- [ ] Auth cookies marked `HttpOnly; Secure; SameSite=Lax`.
- [ ] Test record created in MySQL and verified visible after page refresh.

## Phase D: Post-Launch Operations
- [ ] Automated daily MySQL backup cron active and tested.
- [ ] Log monitoring/rotation verified (`docker compose logs`).
- [ ] Production sign-off recorded by project owner.
