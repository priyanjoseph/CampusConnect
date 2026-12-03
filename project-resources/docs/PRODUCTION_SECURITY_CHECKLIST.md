# CampusConnect School ERP — Production Security Checklist

Verify **every item** below before allowing real users onto a public production environment.

---

## 1. Network & Perimeter Security
- [ ] Host firewall (`ufw` / Security Group) allows inbound TCP `80` and `443` **only** (plus restricted admin SSH).
- [ ] Using `docker-compose.production.yml`, confirm **no** host ports are published for `mysql`, `redis`, `backend-api`, or `backend-spring` (`docker ps` shows only `:80` and `:443` on `campusconnect-reverse-proxy-prod`).
- [ ] `backend-internal` Docker network has `internal: true` so `mysql` and `redis` have zero external internet/LAN reachability.

## 2. TLS / HTTPS & Transport Security
- [ ] Real CA-signed `fullchain.pem` and `privkey.pem` mounted read-only at `/etc/nginx/ssl/`.
- [ ] HTTP (`:80`) permanently redirects (`301`) to HTTPS (`:443`) except `/.well-known/acme-challenge/`.
- [ ] Only `TLSv1.2` and `TLSv1.3` enabled in `frontend/nginx.production.conf`.
- [ ] Security headers active: `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.

## 3. Secrets & Credentials Hygiene
- [ ] `.env.production` created strictly on the server and `chmod 600 .env.production`.
- [ ] `.env.production` is NOT tracked in Git (`git status` stays clean).
- [ ] Newly generated `SECRET_KEY` and identical `JWT_SECRET` (>= 48 chars random) set — dev secret replaced.
- [ ] Newly generated `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, and `REDIS_PASSWORD` set — no hardcoded default passwords.
- [ ] Redis started with `--requirepass` authentication enabled.
- [ ] `DEV_SEED=false` and demo user passwords changed or disabled on live school accounts.

## 4. Application & API Hardening
- [ ] `ENVIRONMENT=production` and `DEBUG=false` in FastAPI (`ENABLE_API_DOCS=false` disables public `/docs` & `/openapi.json`).
- [ ] `SPRING_PROFILES_ACTIVE=prod`, `SPRING_JPA_HIBERNATE_DDL_AUTO=validate`, `server.error.include-stacktrace=never`.
- [ ] `CORS_ORIGINS` and `CORS_ALLOWED_ORIGINS` contain **only** your explicit `https://` production domain(s) (no `*`, no `localhost`).
- [ ] `COOKIE_SECURE=true` and `COOKIE_SAMESITE=lax` active for `HttpOnly` auth cookies over HTTPS.
- [ ] Authentication rate limiting enabled (`RATE_LIMIT_ENABLED=true`, `RATE_LIMIT_LOGIN_MAX=10` per `60s`).
- [ ] Upload limits enforced (`client_max_body_size 15m` in Nginx and extension allowlist in `/documents/upload`).

## 5. Container & RBAC Integrity
- [ ] Both `backend-api` and `backend-spring` execute as non-root `appuser` with `no-new-privileges:true`.
- [ ] Decommissioned roles (`PRINCIPAL`, `PARENT`, `HR`) verified blocked (`403`).
- [ ] Cross-role privilege boundaries verified (`TEACHER` blocked from invoicing, `ACCOUNTANT` blocked from attendance, `STUDENT` blocked from publishing assignments/exams).
