# CampusConnect School ERP — Database Backup & Restore Guide

---

## 1. Automated & Manual MySQL Backup Procedure

All ERP records (`users`, `students`, `staff_members`, `school_classes`, `assignments`, `assignment_submissions`, `student_attendances`, `invoices`, `payments`, `approval_requests`, `school_announcements`, `direct_messages`, `audit_logs`, etc.) reside in the `nuvox_erp` MySQL 8.0 database.

### Manual Hot Backup (Production Compose)
Run on the host without stopping the database (`--single-transaction` ensures consistent InnoDB point-in-time snapshot):

```bash
mkdir -p project-resources/backups
BACKUP_TS=$(date +%Y%m%d_%H%M%S)

docker compose --env-file .env.production -f docker-compose.production.yml exec -T mysql \
  sh -c 'mysqldump -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" --single-transaction --routines --triggers "$MYSQL_DATABASE"' \
  > "project-resources/backups/mysql_prod_${BACKUP_TS}.sql"

# Compress and verify non-empty dump
gzip "project-resources/backups/mysql_prod_${BACKUP_TS}.sql"
ls -lh "project-resources/backups/mysql_prod_${BACKUP_TS}.sql.gz"
```

### Recommended Daily Cron Schedule
Add to root/ops crontab on the production host (`crontab -e`), keeping 14 days locally and syncing off-host:

```cron
0 2 * * * cd /opt/campusconnect && docker compose --env-file .env.production -f docker-compose.production.yml exec -T mysql sh -c 'mysqldump -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" --single-transaction --routines --triggers "$MYSQL_DATABASE"' | gzip > /opt/campusconnect/project-resources/backups/daily_$(date +\%Y\%m\%d).sql.gz && find /opt/campusconnect/project-resources/backups -name "daily_*.sql.gz" -mtime +14 -delete
```

---

## 2. Database Verification Checks

Before trusting a backup file:
1. Confirm compressed size is non-zero (`ls -lh`).
2. Verify SQL dump footer contains `-- Dump completed`:
   ```bash
   zgrep -n "Dump completed" project-resources/backups/mysql_prod_<TIMESTAMP>.sql.gz
   ```

---

## 3. Step-by-Step Database Restore Procedure

> **Warning:** Restoring a dump overwrites target database tables. Always create a safety dump of the current state first!

1. **Stop backend writers** (keep MySQL running):
   ```bash
   docker compose --env-file .env.production -f docker-compose.production.yml stop backend-api backend-spring
   ```
2. **Capture a pre-restore safety backup** of the current database if accessible.
3. **Restore the verified SQL dump** into `nuvox_erp`:
   ```bash
   gunzip -c project-resources/backups/mysql_prod_<TIMESTAMP>.sql.gz | \
     docker compose --env-file .env.production -f docker-compose.production.yml exec -T mysql \
     sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
   ```
4. **Restart backend services** and verify schema & health:
   ```bash
   docker compose --env-file .env.production -f docker-compose.production.yml start backend-api backend-spring
   curl -fsS https://erp.yourdomain.example/api/v1/health
   curl -fsS https://erp.yourdomain.example/spring/actuator/health
   ```
5. **Confirm record counts** (`users`, `students`, `invoices`, `assignments`) match expected baseline.
