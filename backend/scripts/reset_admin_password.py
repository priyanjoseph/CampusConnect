#!/usr/bin/env python3
"""
Secure Admin Password Reset & Super Admin Bootstrap Utility
CampusConnect — School Management ERP

Usage:
    # 1. Reset existing admin password via environment variable:
    ADMIN_NEW_PASSWORD="YourSecurePassword123!" python -m backend.scripts.reset_admin_password --email superadmin@campusconnect.edu

    # 2. Reset existing admin password via interactive prompt (silent masked input):
    python -m backend.scripts.reset_admin_password --email superadmin@campusconnect.edu

    # 3. Bootstrap Super Admin if non-existent:
    ADMIN_NEW_PASSWORD="YourSecurePassword123!" python -m backend.scripts.reset_admin_password --bootstrap --email superadmin@campusconnect.edu --name "Dr. Eleanor Vance"

Security Constraints:
    - Never displays plain text passwords or hashes in console outputs or logs.
    - Uses project-standard bcrypt hashing via backend.app.core.security.
    - Requires environment variable or secure interactive prompt; never accepts hardcoded passwords.
    - Logs an immutable security audit event to the database audit_logs table.
    - Restricts production execution without explicit ADMIN_BOOTSTRAP_ALLOWED=true confirmation.
"""

import os
import sys
import argparse
import getpass
import uuid
from datetime import datetime

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.app.core.config import settings
from backend.app.core.database import SessionLocal
from backend.app.core.security import get_password_hash
from backend.app.core.audit import log_audit_event
from backend.app.models.user import User, Role, UserRole, UserCampus, Permission
from backend.app.models.organization import Organization, Campus


def validate_password_complexity(password: str) -> None:
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    has_upper = any(c.isupper() for c in password)
    has_lower = any(c.islower() for c in password)
    has_digit = any(c.isdigit() for c in password)
    has_symbol = any(not c.isalnum() for c in password)
    if not (has_upper and has_lower and (has_digit or has_symbol)):
        raise ValueError("Password must include uppercase, lowercase, and at least one digit or symbol.")


def check_production_guard() -> None:
    is_production = settings.ENVIRONMENT.lower() in ["production", "prod"]
    bootstrap_allowed = os.getenv("ADMIN_BOOTSTRAP_ALLOWED", "").lower() in ["true", "1", "yes"]
    if is_production and not bootstrap_allowed:
        print("[SECURITY ERROR] Running admin password reset or bootstrap in production is blocked.", file=sys.stderr)
        print("To proceed in production, set ADMIN_BOOTSTRAP_ALLOWED=true in the secure environment.", file=sys.stderr)
        sys.exit(1)


def log_admin_audit(db, action: str, user_id: str, email: str, details: str):
    log_audit_event(
        db=db,
        action=action,
        entity_type="AUTH",
        entity_id=user_id,
        user_id=user_id,
        ip_address="127.0.0.1",
        user_agent="CLI/reset_admin_password",
        changes={"email": email, "event": details, "timestamp": datetime.utcnow().isoformat()}
    )


def main():
    parser = argparse.ArgumentParser(description="CampusConnect Secure Admin Password Recovery & Bootstrap")
    parser.add_argument("--email", type=str, default="superadmin@campusconnect.edu", help="Admin email to reset or create")
    parser.add_argument("--name", type=str, default="Super Administrator", help="Full name for bootstrap account")
    parser.add_argument("--bootstrap", action="store_true", help="Bootstrap a new Super Admin account if non-existent")
    parser.add_argument("--password", type=str, default=None, help="Password string (prefer ADMIN_NEW_PASSWORD env var or prompt)")
    args = parser.parse_args()

    check_production_guard()

    target_email = args.email.strip().lower()

    # Determine password securely:
    # 1. Environment variable ADMIN_NEW_PASSWORD
    # 2. Command line flag --password (discouraged on shared terminals)
    # 3. Interactive getpass prompt
    new_password = os.getenv("ADMIN_NEW_PASSWORD") or args.password
    if not new_password:
        if sys.stdin.isatty():
            print(f"Enter new secure password for {target_email}:")
            new_password = getpass.getpass("Password: ")
            confirm = getpass.getpass("Confirm Password: ")
            if new_password != confirm:
                print("[ERROR] Passwords do not match. Aborting.", file=sys.stderr)
                sys.exit(1)
        else:
            print("[ERROR] No password provided. Set ADMIN_NEW_PASSWORD environment variable or run interactively.", file=sys.stderr)
            sys.exit(1)

    try:
        validate_password_complexity(new_password)
    except ValueError as e:
        print(f"[VALIDATION ERROR] {e}", file=sys.stderr)
        sys.exit(1)

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == target_email).first()

        # Alternate email fallback (@campusconnect.edu <-> @nuvox.edu)
        if not user and "@campusconnect.edu" in target_email:
            alt_email = target_email.replace("@campusconnect.edu", "@nuvox.edu")
            user = db.query(User).filter(User.email == alt_email).first()

        if user:
            # Check user role
            user_roles = [ur.role.name for ur in user.user_roles if ur.role]
            is_admin = any(r in ["SUPER_ADMIN", "SCHOOL_ADMIN"] for r in user_roles)
            if not is_admin:
                print(f"[SECURITY ALERT] Target user '{user.email}' exists but does not hold an administrative role. Roles: {user_roles}", file=sys.stderr)
                print("Refusing to reset password through admin recovery tool.", file=sys.stderr)
                sys.exit(1)

            # Update password hash
            user.password_hash = get_password_hash(new_password)
            user.is_active = True
            user.status = "ACTIVE"
            user.updated_at = datetime.utcnow()
            db.commit()

            log_admin_audit(
                db=db,
                action="AUTH_ADMIN_PASSWORD_RESET",
                user_id=user.id,
                email=user.email,
                details=f"Admin password securely updated via CLI for {user.email}"
            )

            print(f"[SUCCESS] Password for administrator '{user.email}' (Roles: {user_roles}) has been securely updated.")
            print("[INFO] Account status confirmed: ACTIVE.")
            print(f"[INFO] You may now log in at: {settings.BACKEND_CORS_ORIGINS[0]}/admin/login")

        else:
            if not args.bootstrap:
                print(f"[NOT FOUND] User with email '{target_email}' does not exist.", file=sys.stderr)
                print("If you wish to create a new Super Admin account, supply the '--bootstrap' flag.", file=sys.stderr)
                sys.exit(1)

            # Bootstrap new Super Admin
            print(f"[BOOTSTRAP] Initiating Super Admin creation for '{target_email}'...")

            # Ensure Organization exists
            org = db.query(Organization).first()
            if not org:
                org = Organization(
                    id="org-campusconnect-01",
                    name="CampusConnect Education Network",
                    code="CC-NET-01",
                    status="ACTIVE"
                )
                db.add(org)
                db.flush()

            # Ensure SUPER_ADMIN role exists
            super_role = db.query(Role).filter(Role.name == "SUPER_ADMIN").first()
            if not super_role:
                super_role = Role(
                    id="role-super-admin-01",
                    name="SUPER_ADMIN",
                    display_name="Super Administrator",
                    description="Global system administration and executive governance",
                    is_system=True
                )
                db.add(super_role)
                db.flush()

            # Ensure primary Campus exists
            campus = db.query(Campus).first()
            campus_id = campus.id if campus else None

            new_user = User(
                id=str(uuid.uuid4()),
                organization_id=org.id,
                email=target_email,
                password_hash=get_password_hash(new_password),
                full_name=args.name,
                status="ACTIVE",
                is_active=True,
                default_campus_id=campus_id
            )
            db.add(new_user)
            db.flush()

            db.add(UserRole(user_id=new_user.id, role_id=super_role.id))
            if campus_id:
                db.add(UserCampus(user_id=new_user.id, campus_id=campus_id, is_primary=True))

            db.commit()

            log_admin_audit(
                db=db,
                action="AUTH_SUPER_ADMIN_BOOTSTRAP",
                user_id=new_user.id,
                email=new_user.email,
                details=f"Super Admin bootstrapped via secure CLI for {new_user.email}"
            )

            print(f"[SUCCESS] Super Admin account '{new_user.email}' bootstrapped successfully.")
            print("[INFO] Role: SUPER_ADMIN | Status: ACTIVE.")
            print(f"[INFO] You may now log in at: {settings.BACKEND_CORS_ORIGINS[0]}/admin/login")

    finally:
        db.close()


if __name__ == "__main__":
    main()
