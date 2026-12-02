# CampusConnect School ERP — Production Environment Setup

## 1. Environment File Separation

| Environment | File / Compose | Purpose |
| :--- | :--- | :--- |
| **Local Development** | `.env`, `backend/.env`, `frontend/.env`, `docker-compose.yml` | Local development & automated testing (`ENVIRONMENT=development`, `DEV_SEED=true`, local ports). |
| **Production** | `.env.production` (from `.env.production.example`), `docker-compose.production.yml` | Strict production mode (`ENVIRONMENT=production`, `DEV_SEED=false`, fail-fast secret validation). |

> Never mix local `.env` files with production deployments. `frontend/.dockerignore` explicitly excludes local `.env*` files so Vite builds cleanly with production build args (`VITE_API_URL=/api/v1`).

---

## 2. How to Generate Strong Production Secrets

Run on the target deployment machine (or in your secret manager) and paste directly into `.env.production`:

```bash
# 1. Shared JWT Secret (use the SAME value for both SECRET_KEY and JWT_SECRET)
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
# Alternative via OpenSSL:
openssl rand -base64 48

# 2. MySQL Root Password
python3 -c "import secrets; print(secrets.token_urlsafe(32))"

# 3. MySQL Application Password (avoid '#' or '@' characters to keep URLs clean)
python3 -c "import secrets; print(secrets.token_hex(24))"

# 4. Redis Password
python3 -c "import secrets; print(secrets.token_hex(24))"
```

---

## 3. Creating `.env.production`

1. Copy the template on the production host:
   ```bash
   cp .env.production.example .env.production
   chmod 600 .env.production
   ```
2. Replace every `<REPLACE_WITH_...>` placeholder in `.env.production`:
   - `SECRET_KEY` and `JWT_SECRET` (must match identically so FastAPI and Spring Boot share JWT verification).
   - `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD`, `DATABASE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`.
   - `REDIS_PASSWORD`, `REDIS_URL`.
   - `DOMAIN_NAME`, `CORS_ORIGINS`, `CORS_ALLOWED_ORIGINS` (e.g., `https://erp.yourdomain.example`).
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` if outbound email is enabled.
3. Verify no placeholder remains:
   ```bash
   grep -n "REPLACE" .env.production
   # Expected: zero matches
   ```

---

## 4. Fail-Fast Startup Protection

Both backends validate critical production variables on boot:
- **Docker Compose (`docker-compose.production.yml`):** Uses `${VAR:?VAR is required}` syntax so Compose aborts immediately if any secret is unset.
- **FastAPI (`backend/app/core/config.py`):** Raises `ValueError` when `ENVIRONMENT=production` if `SECRET_KEY` is < 32 chars or matches any known dev key, if `DATABASE_URL` uses dev credentials or SQLite, or if `CORS_ORIGINS` contains `*` or `localhost`.
- **Spring Boot (`application-prod.yml`):** Defines zero fallback defaults for `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET`, or `CORS_ALLOWED_ORIGINS` under `-Dspring.profiles.active=prod`.
