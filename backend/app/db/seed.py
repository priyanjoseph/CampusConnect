import os
import uuid
from datetime import datetime
from sqlalchemy.orm import Session
from backend.app.core.security import get_password_hash
from backend.app.models.organization import Organization, Campus
from backend.app.models.user import (
    Role,
    Permission,
    User,
    UserRole,
    UserCampus
)
from backend.app.models.audit import AuditLog

def seed_database(db: Session):
    # Check if already seeded
    existing_org = db.query(Organization).first()
    if existing_org:
        campus_dt = db.query(Campus).filter(Campus.code == "CAMPUS-DT").first()
        campus_id = campus_dt.id if campus_dt else None

        # 1. Ensure PRINCIPAL role exists (migrating SCHOOL_ADMIN if needed)
        principal_role = db.query(Role).filter(Role.name == "PRINCIPAL").first()
        school_admin_role = db.query(Role).filter(Role.name == "SCHOOL_ADMIN").first()
        if not principal_role and school_admin_role:
            school_admin_role.name = "PRINCIPAL"
            school_admin_role.display_name = "School Principal"
            school_admin_role.description = "Academic leadership, curriculum oversight, and school operations"
            db.commit()
            principal_role = school_admin_role
        elif not principal_role:
            principal_role = Role(
                id="role-principal-02",
                name="PRINCIPAL",
                display_name="School Principal",
                description="Academic leadership, curriculum oversight, and school operations",
                is_system=True
            )
            perms = db.query(Permission).filter(Permission.code.in_([
                "campus:manage", "academic:manage", "attendance:mark", "attendance:view", "grades:enter", "grades:view"
            ])).all()
            principal_role.permissions = perms
            db.add(principal_role)
            db.flush()

        # 2. Ensure ADMIN role exists
        admin_role = db.query(Role).filter(Role.name == "ADMIN").first()
        if not admin_role:
            admin_role = Role(
                id="role-admin-08",
                name="ADMIN",
                display_name="School Administrator",
                description="Administrative role with staff management permissions",
                is_system=True
            )
            perms = db.query(Permission).filter(Permission.code.in_([
                "campus:manage", "users:admin", "audit:read", "academic:manage", "attendance:mark", "attendance:view", "grades:enter", "grades:view"
            ])).all()
            admin_role.permissions = perms
            db.add(admin_role)
            db.flush()

        # 3. Ensure admin@campusconnect.edu user exists
        admin_user = db.query(User).filter(User.email == "admin@campusconnect.edu").first()
        if not admin_user:
            admin_pwd = os.environ.get("ADMIN_SEED_PASSWORD", "Admin123!")
            admin_user = User(
                id="usr-admin-08",
                organization_id=existing_org.id,
                email="admin@campusconnect.edu",
                password_hash=get_password_hash(admin_pwd),
                full_name="School Administrator",
                phone="+1 (212) 555-0199",
                status="ACTIVE",
                default_campus_id=campus_id,
                must_change_password=False
            )
            db.add(admin_user)
            db.flush()
            db.add(UserRole(user_id=admin_user.id, role_id=admin_role.id))
            if campus_id:
                db.add(UserCampus(user_id=admin_user.id, campus_id=campus_id, is_primary=True))
            db.commit()
            print("[SEED] Seeded missing ADMIN role and admin@campusconnect.edu user!")

        # 4. Ensure principal@campusconnect.edu user has PRINCIPAL role
        principal_user = db.query(User).filter(User.email == "principal@campusconnect.edu").first()
        if principal_user:
            # Check if mapped to PRINCIPAL
            has_principal_role = any(ur.role and ur.role.name == "PRINCIPAL" for ur in principal_user.user_roles)
            if not has_principal_role:
                db.add(UserRole(user_id=principal_user.id, role_id=principal_role.id))
                db.commit()

        # 5. Ensure STUDENT role and user exist
        student_role = db.query(Role).filter(Role.name == "STUDENT").first()
        if not student_role:
            student_role = Role(
                id="role-student-06",
                name="STUDENT",
                display_name="Enrolled Student",
                description="Student portal for viewing timetable, grades, attendance, and coursework",
                is_system=True
            )
            perms = db.query(Permission).filter(Permission.code.in_(["attendance:view", "grades:view", "child:learning_view"])).all()
            student_role.permissions = perms
            db.add(student_role)
            db.flush()

        student_user = db.query(User).filter(User.email == "student@campusconnect.edu").first()
        if not student_user:
            student_user = User(
                id="usr-student-06",
                organization_id=existing_org.id,
                email="student@campusconnect.edu",
                password_hash=get_password_hash("Student123!"),
                full_name="Aarav Sharma",
                phone="+1 (212) 555-0177",
                status="ACTIVE",
                default_campus_id=campus_id
            )
            db.add(student_user)
            db.flush()
            db.add(UserRole(user_id=student_user.id, role_id=student_role.id))
            if campus_id:
                db.add(UserCampus(user_id=student_user.id, campus_id=campus_id, is_primary=True))
            db.commit()

        # 6. Ensure HR role and user exist
        hr_role = db.query(Role).filter(Role.name == "HR").first()
        if not hr_role:
            hr_role = Role(
                id="role-hr-07",
                name="HR",
                display_name="Human Resources Manager",
                description="HR management, payroll processing, leave approvals, and staff records",
                is_system=True
            )
            perms = db.query(Permission).filter(Permission.code.in_(["payroll:manage", "attendance:view"])).all()
            hr_role.permissions = perms
            db.add(hr_role)
            db.flush()

        hr_user = db.query(User).filter(User.email == "hr@campusconnect.edu").first()
        if not hr_user:
            hr_user = User(
                id="usr-hr-07",
                organization_id=existing_org.id,
                email="hr@campusconnect.edu",
                password_hash=get_password_hash("Hr123!"),
                full_name="Ms. Linda Foster",
                phone="+1 (212) 555-0166",
                status="ACTIVE",
                default_campus_id=campus_id
            )
            db.add(hr_user)
            db.flush()
            db.add(UserRole(user_id=hr_user.id, role_id=hr_role.id))
            if campus_id:
                db.add(UserCampus(user_id=hr_user.id, campus_id=campus_id, is_primary=True))
            db.commit()

        return existing_org

    print("[SEED] Starting database initialization with enterprise seed data...")

    # 1. Create Organization
    org = Organization(
        id="org-campusconnect-global-01",
        name="CampusConnect Global Educational Trust",
        code="CAMPUSCONNECT-GLOBAL",
        logo_url="https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=128&q=80",
        contact_email="governance@campusconnect.edu",
        phone="+1 (555) 019-2831",
        website="https://campusconnect.edu"
    )
    db.add(org)
    db.flush()

    # 2. Create Multi-Campuses
    campus_dt = Campus(
        id="c-downtown-01",
        organization_id=org.id,
        name="CampusConnect Downtown International Campus",
        code="CAMPUS-DT",
        city="New York",
        state="New York",
        address="100 Academic Boulevard, Financial District",
        phone="+1 (212) 555-0144",
        email="downtown@campusconnect.edu",
        timezone="America/New_York",
        status="ACTIVE"
    )
    campus_nf = Campus(
        id="c-northfield-02",
        organization_id=org.id,
        name="CampusConnect Northfield STEM Campus",
        code="CAMPUS-NF",
        city="Boston",
        state="Massachusetts",
        address="75 Innovation Way, Cambridge Area",
        phone="+1 (617) 555-0182",
        email="northfield@campusconnect.edu",
        timezone="America/New_York",
        status="ACTIVE"
    )
    campus_wr = Campus(
        id="c-westriver-03",
        organization_id=org.id,
        name="CampusConnect West River Academy",
        code="CAMPUS-WR",
        city="Chicago",
        state="Illinois",
        address="220 Lakeview Crescent",
        phone="+1 (312) 555-0199",
        email="westriver@campusconnect.edu",
        timezone="America/Chicago",
        status="ACTIVE"
    )
    db.add_all([campus_dt, campus_nf, campus_wr])
    db.flush()

    # 3. Create Granular Permissions
    permissions_data = [
        ("perm-org-manage", "org:manage", "Manage Organization & Governance", "GOVERNANCE"),
        ("perm-campus-manage", "campus:manage", "Manage Campuses & Branches", "GOVERNANCE"),
        ("perm-users-admin", "users:admin", "Administer Users and Role Assignments", "IAM"),
        ("perm-audit-read", "audit:read", "View System Security Audit Trail", "AUDIT"),
        ("perm-academic-manage", "academic:manage", "Manage Classes, Subjects, and Terms", "ACADEMICS"),
        ("perm-attendance-mark", "attendance:mark", "Record Class & Staff Attendance", "OPERATIONS"),
        ("perm-attendance-view", "attendance:view", "View Attendance Reports and Trends", "OPERATIONS"),
        ("perm-grades-enter", "grades:enter", "Enter and Moderate Student Exam Marks", "ACADEMICS"),
        ("perm-grades-view", "grades:view", "View Academic Grades and Progress", "ACADEMICS"),
        ("perm-finance-manage", "finance:manage", "Manage Fee Plans, Invoices & Accounts", "FINANCE"),
        ("perm-finance-pay", "finance:pay", "Simulate/Pay Student Invoices", "FINANCE"),
        ("perm-payroll-manage", "payroll:manage", "Manage Staff Payroll and Contracts", "HR"),
        ("perm-child-learning", "child:learning_view", "Access Embedded Child Learning View", "PORTAL"),
    ]

    permission_objs = {}
    for pid, pcode, pname, pcat in permissions_data:
        p = Permission(id=pid, code=pcode, display_name=pname, category=pcat)
        db.add(p)
        permission_objs[pcode] = p
    db.flush()

    # 4. Create Standard System Roles (8 distinct roles)
    role_super_admin = Role(
        id="role-super-admin-01",
        name="SUPER_ADMIN",
        display_name="Super Administrator",
        description="Global organizational control across all campuses and system settings",
        is_system=True
    )
    role_admin = Role(
        id="role-admin-08",
        name="ADMIN",
        display_name="School Administrator",
        description="Administrative role with staff management permissions",
        is_system=True
    )
    role_principal = Role(
        id="role-school-admin-02",
        name="PRINCIPAL",
        display_name="School Principal",
        description="Academic leadership, curriculum oversight, and school operations",
        is_system=True
    )
    role_teacher = Role(
        id="role-teacher-03",
        name="TEACHER",
        display_name="Classroom Faculty / Teacher",
        description="Classroom teacher managing attendance, timetable, assignments, and grades",
        is_system=True
    )
    role_parent = Role(
        id="role-parent-04",
        name="PARENT",
        display_name="Parent / Guardian",
        description="Parent account with embedded Child Learning View (no separate student dashboard)",
        is_system=True
    )
    role_accountant = Role(
        id="role-accountant-05",
        name="ACCOUNTANT",
        display_name="Finance & HR Accountant",
        description="Manages fee collection, billing, receipts, and staff payroll records",
        is_system=True
    )
    role_student = Role(
        id="role-student-06",
        name="STUDENT",
        display_name="Enrolled Student",
        description="Student portal for viewing timetable, grades, attendance, and coursework",
        is_system=True
    )
    role_hr = Role(
        id="role-hr-07",
        name="HR",
        display_name="Human Resources Manager",
        description="HR management, payroll processing, leave approvals, and staff records",
        is_system=True
    )

    # Assign permissions to roles
    role_super_admin.permissions = list(permission_objs.values())
    role_admin.permissions = [
        permission_objs["campus:manage"],
        permission_objs["users:admin"],
        permission_objs["audit:read"],
        permission_objs["academic:manage"],
        permission_objs["attendance:mark"],
        permission_objs["attendance:view"],
        permission_objs["grades:enter"],
        permission_objs["grades:view"],
    ]
    role_principal.permissions = [
        permission_objs["campus:manage"],
        permission_objs["audit:read"],
        permission_objs["academic:manage"],
        permission_objs["attendance:mark"],
        permission_objs["attendance:view"],
        permission_objs["grades:enter"],
        permission_objs["grades:view"],
    ]
    role_teacher.permissions = [
        permission_objs["academic:manage"],
        permission_objs["attendance:mark"],
        permission_objs["attendance:view"],
        permission_objs["grades:enter"],
        permission_objs["grades:view"],
    ]
    role_student.permissions = [
        permission_objs["attendance:view"],
        permission_objs["grades:view"],
        permission_objs["child:learning_view"],
    ]
    role_parent.permissions = [
        permission_objs["attendance:view"],
        permission_objs["grades:view"],
        permission_objs["finance:pay"],
        permission_objs["child:learning_view"],
    ]
    role_accountant.permissions = [
        permission_objs["finance:manage"],
        permission_objs["finance:pay"],
        permission_objs["payroll:manage"],
        permission_objs["attendance:view"],
    ]
    role_hr.permissions = [
        permission_objs["payroll:manage"],
        permission_objs["attendance:view"],
    ]

    db.add_all([role_super_admin, role_admin, role_principal, role_teacher, role_student, role_parent, role_accountant, role_hr])
    db.flush()

    # 5. Create Seed Users
    # Check env vars for production security
    dev_mode = os.environ.get("DEV_SEED", "true").lower() == "true"
    super_email = os.environ.get("SUPER_ADMIN_EMAIL", "superadmin@campusconnect.edu")
    super_pwd = os.environ.get("SUPER_ADMIN_PASSWORD", "Admin123!" if dev_mode else None)
    if not super_pwd:
        super_pwd = str(uuid.uuid4())[:12] + "!Aa1"

    pass_super = get_password_hash(super_pwd)
    pass_admin = get_password_hash("Admin123!" if dev_mode else super_pwd)
    pass_principal = get_password_hash("Admin123!" if dev_mode else super_pwd)
    pass_teacher = get_password_hash("Teacher123!" if dev_mode else super_pwd)
    pass_parent = get_password_hash("Parent123!" if dev_mode else super_pwd)
    pass_finance = get_password_hash("Finance123!" if dev_mode else super_pwd)
    pass_student = get_password_hash("Student123!" if dev_mode else super_pwd)
    pass_hr = get_password_hash("Hr123!" if dev_mode else super_pwd)

    user_super = User(
        id="usr-superadmin-01",
        organization_id=org.id,
        email=super_email,
        password_hash=pass_super,
        full_name="Dr. Eleanor Vance",
        phone="+1 (212) 555-0100",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )
    user_admin = User(
        id="usr-admin-08",
        organization_id=org.id,
        email="admin@campusconnect.edu",
        password_hash=pass_admin,
        full_name="School Administrator",
        phone="+1 (212) 555-0199",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )
    user_principal = User(
        id="usr-principal-02",
        organization_id=org.id,
        email="principal@campusconnect.edu",
        password_hash=pass_principal,
        full_name="Prof. Marcus Sterling",
        phone="+1 (212) 555-0122",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )
    user_teacher = User(
        id="usr-teacher-03",
        organization_id=org.id,
        email="teacher@campusconnect.edu",
        password_hash=pass_teacher,
        full_name="Ms. Sarah Jenkins",
        phone="+1 (212) 555-0144",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )
    user_parent = User(
        id="usr-parent-04",
        organization_id=org.id,
        email="parent@campusconnect.edu",
        password_hash=pass_parent,
        full_name="Mr. Rajesh Sharma",
        phone="+1 (212) 555-0188",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )
    user_accountant = User(
        id="usr-accountant-05",
        organization_id=org.id,
        email="accountant@campusconnect.edu",
        password_hash=pass_finance,
        full_name="Mr. David Chen, CPA",
        phone="+1 (212) 555-0155",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )
    user_student = User(
        id="usr-student-06",
        organization_id=org.id,
        email="student@campusconnect.edu",
        password_hash=pass_student,
        full_name="Aarav Sharma",
        phone="+1 (212) 555-0177",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )
    user_hr = User(
        id="usr-hr-07",
        organization_id=org.id,
        email="hr@campusconnect.edu",
        password_hash=pass_hr,
        full_name="Ms. Linda Foster",
        phone="+1 (212) 555-0166",
        status="ACTIVE",
        default_campus_id=campus_dt.id,
        must_change_password=False
    )

    db.add_all([user_super, user_admin, user_principal, user_teacher, user_parent, user_accountant, user_student, user_hr])
    db.flush()

    # 6. Map User Roles
    db.add_all([
        UserRole(user_id=user_super.id, role_id=role_super_admin.id),
        UserRole(user_id=user_admin.id, role_id=role_admin.id),
        UserRole(user_id=user_principal.id, role_id=role_principal.id),
        UserRole(user_id=user_teacher.id, role_id=role_teacher.id),
        UserRole(user_id=user_parent.id, role_id=role_parent.id),
        UserRole(user_id=user_accountant.id, role_id=role_accountant.id),
        UserRole(user_id=user_student.id, role_id=role_student.id),
        UserRole(user_id=user_hr.id, role_id=role_hr.id),
    ])

    # 7. Map User Campuses
    db.add_all([
        UserCampus(user_id=user_super.id, campus_id=campus_dt.id, is_primary=True),
        UserCampus(user_id=user_super.id, campus_id=campus_nf.id, is_primary=False),
        UserCampus(user_id=user_super.id, campus_id=campus_wr.id, is_primary=False),
        UserCampus(user_id=user_admin.id, campus_id=campus_dt.id, is_primary=True),
        UserCampus(user_id=user_principal.id, campus_id=campus_dt.id, is_primary=True),
        UserCampus(user_id=user_principal.id, campus_id=campus_nf.id, is_primary=False),
        UserCampus(user_id=user_teacher.id, campus_id=campus_dt.id, is_primary=True),
        UserCampus(user_id=user_student.id, campus_id=campus_dt.id, is_primary=True),
        UserCampus(user_id=user_parent.id, campus_id=campus_dt.id, is_primary=True),
        UserCampus(user_id=user_accountant.id, campus_id=campus_dt.id, is_primary=True),
        UserCampus(user_id=user_hr.id, campus_id=campus_dt.id, is_primary=True),
    ])

    # 8. Create Initial Seed Audit Logs
    audit1 = AuditLog(
        campus_id=campus_dt.id,
        user_id=user_super.id,
        action="SYSTEM_INIT",
        entity_type="ORGANIZATION",
        entity_id=org.id,
        ip_address="127.0.0.1",
        user_agent="System Bootstrap / Lifespan",
        changes={"status": "INITIALIZED", "campuses_count": 3}
    )
    db.add(audit1)
    db.commit()
    print("[SEED] Successfully seeded organizations, campuses, roles, permissions, demo users and audit logs!")
    return org
