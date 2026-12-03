# CampusConnect School ERP — Production Rollback Plan

If a future deployment or upgrade introduces regressions, schema errors, or service instability, follow this step-by-step rollback plan.

---

## 1. Trigger Conditions for Rollback
Initiate rollback immediately if any of the following occur after cutover:
- `/api/v1/health` or `/spring/actuator/health` remains unhealthy for > 2 minutes.
- Login/authentication fails for active roles (`SUPER_ADMIN`, `ADMIN`, `TEACHER`, `STUDENT`, `ACCOUNTANT`).
- Flyway validation or Hibernate `validate` fails at Spring Boot startup.
- Critical RBAC boundaries fail verification.

---

## 2. Application Rollback (Zero Data Loss — Safe Container Revert)

> **Never execute `docker compose down -v`.** Docker volumes (`mysql_data`, `redis_data`) hold live database state.

1. **Tag known-good images before every release:**
   ```bash
   docker tag school-backend-api:latest school-backend-api:rollback
   docker tag school-backend-spring:latest school-backend-spring:rollback
   docker tag school-frontend:latest school-frontend:rollback
   ```
2. **Revert Git commit & rebuild previous release (or restore `:rollback` tags):**
   ```bash
   git checkout <PREVIOUS_STABLE_COMMIT_OR_TAG>
   docker compose --env-file .env.production -f docker-compose.production.yml build
   docker compose --env-file .env.production -f docker-compose.production.yml up -d --no-deps backend-api backend-spring frontend
   ```
3. **Reload reverse proxy DNS cache** if backend containers were recreated:
   ```bash
   docker compose --env-file .env.production -f docker-compose.production.yml restart frontend
   ```

---

## 3. Database Rollback (Only If Schema/Data Corruption Occurred)
1. Stop `backend-api` and `backend-spring` cleanly.
2. Restore the pre-deployment backup captured immediately prior to cutover following `PRODUCTION_DATABASE_BACKUP_AND_RESTORE.md`.
3. Bring `backend-api`, `backend-spring`, and `frontend` back online and verify `/api/v1/health` and login flows.

---

## 4. Post-Rollback Verification
- [ ] `GET /api/v1/health` returns `status: HEALTHY`, `database: CONNECTED`, `redis: CONNECTED`.
- [ ] `GET /spring/actuator/health` returns `UP`.
- [ ] Active role login succeeds and dashboard data loads from MySQL.
- [ ] Incident root cause documented before attempting next deployment.
