import uuid
import pytest
from fastapi.testclient import TestClient

from backend.app.core.security import get_password_hash
from backend.app.models.user import User, Role, UserRole, UserCampus
from backend.app.models.organization import Campus
from backend.app.models.erp import DirectMessage
from backend.app.api.v1.core_erp import STUDENTS, DOCUMENTS, INVOICES


def _login_headers(client: TestClient, email: str, password: str) -> dict:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _ensure_student_user(db, user_id: str, email: str, full_name: str, password: str = "StudentPass123!") -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        return user
    student_role = db.query(Role).filter(Role.name == "STUDENT").first()
    campus = db.query(Campus).first()
    campus_id = campus.id if campus else "c-downtown-01"
    user = User(
        id=user_id,
        organization_id="org-nuvox-01",
        email=email,
        password_hash=get_password_hash(password),
        full_name=full_name,
        status="ACTIVE",
        is_active=True,
        default_campus_id=campus_id,
    )
    db.add(user)
    db.flush()
    if student_role:
        db.add(UserRole(user_id=user.id, role_id=student_role.id))
    db.add(UserCampus(user_id=user.id, campus_id=campus_id, is_primary=True))
    db.commit()
    return user


def test_unauthenticated_sensitive_endpoints_return_401(client: TestClient):
    get_endpoints = [
        "/api/v1/core/academics/classes",
        "/api/v1/core/academics/sections",
        "/api/v1/core/academics/years",
        "/api/v1/core/academics/subjects",
        "/api/v1/core/academics/allocations",
        "/api/v1/core/staff",
        "/api/v1/core/timetable",
        "/api/v1/core/attendance/today",
        "/api/v1/core/attendance/students",
        "/api/v1/core/attendance/records",
        "/api/v1/core/attendance/student-history?studentId=stu-aryan-01",
        "/api/v1/core/students/stu-aryan-01/performance-report",
        "/api/v1/core/assignments",
        "/api/v1/core/assignments/submissions",
        "/api/v1/core/assignments/asgn-01/submissions",
        "/api/v1/core/examinations",
        "/api/v1/core/examinations/schedules",
        "/api/v1/core/examinations/marks",
        "/api/v1/core/examinations/report-card/stu-aryan-01",
        "/api/v1/core/examinations/students/stu-aryan-01/marks",
        "/api/v1/core/documents",
        "/api/v1/core/documents/doc-01/download",
        "/api/v1/core/documents/doc-01/download-signed",
        "/api/v1/core/finance/fee-structures",
        "/api/v1/core/finance/reconcile",
        "/api/v1/core/finance/invoices",
        "/api/v1/core/finance/invoices/inv-001",
        "/api/v1/core/finance/payments",
        "/api/v1/core/hr/salary-slips",
        "/api/v1/core/hr/payroll/preview?month=12&year=2026",
        "/api/v1/core/operations/library/books",
        "/api/v1/core/operations/transport/routes",
        "/api/v1/core/operations/inventory/items",
    ]
    for path in get_endpoints:
        res = client.get(path)
        assert res.status_code == 401, f"Expected 401 for GET {path}, got {res.status_code}"

    post_endpoints = [
        ("/api/v1/core/finance/fee-structures", {"amount": 1000}),
        ("/api/v1/core/finance/payments", {"invoice_id": "inv-001", "amount": 100, "payment_method": "UPI", "transaction_reference": "T1"}),
        ("/api/v1/core/hr/generate-payroll", {"month": 12, "year": 2026}),
        ("/api/v1/core/timetable/generate", {"section_id": "sec-10a"}),
        ("/api/v1/core/academics/years", {"name": "2027-2028"}),
    ]
    for path, body in post_endpoints:
        res = client.post(path, json=body)
        assert res.status_code == 401, f"Expected 401 for POST {path}, got {res.status_code}"


def test_role_based_access_control_across_all_five_active_roles(client: TestClient):
    super_headers = _login_headers(client, "superadmin@campusconnect.edu", "Admin123!")
    admin_headers = _login_headers(client, "admin@campusconnect.edu", "Admin123!")
    teacher_headers = _login_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    student_headers = _login_headers(client, "student@campusconnect.edu", "Student123!")
    accountant_headers = _login_headers(client, "accountant@campusconnect.edu", "Finance123!")

    # 1. STUDENT blocked from HR, finance writes, academic mutations, grading, exams, and CSV exports
    assert client.get("/api/v1/core/hr/salary-slips", headers=student_headers).status_code == 403
    assert client.post("/api/v1/core/hr/generate-payroll", json={"month": 11, "year": 2026}, headers=student_headers).status_code == 403
    assert client.get("/api/v1/core/finance/fee-structures", headers=student_headers).status_code == 403
    assert client.post("/api/v1/core/finance/payments", json={"invoice_id": "inv-001", "amount": 50, "payment_method": "UPI", "transaction_reference": "STU-HACK"}, headers=student_headers).status_code == 403
    assert client.post("/api/v1/core/academics/years", json={"name": "2028-2029"}, headers=student_headers).status_code == 403
    assert client.post("/api/v1/core/assignments", json={"title": "Fake", "description": "Fake"}, headers=student_headers).status_code == 403
    assert client.post("/api/v1/core/assignments/submissions/sub-01/grade", json={"marks_awarded": 100}, headers=student_headers).status_code == 403
    assert client.post("/api/v1/core/examinations/marks", json={"marks": []}, headers=student_headers).status_code == 403
    assert client.get("/api/v1/core/students", headers=student_headers).status_code == 403
    assert client.get("/api/v1/core/staff", headers=student_headers).status_code == 403
    assert client.get("/api/v1/reports/export/csv?report_type=students", headers=student_headers).status_code == 403

    # 2. ACCOUNTANT blocked from unrelated student/academic administration & academic CSV exports
    assert client.get("/api/v1/core/students", headers=accountant_headers).status_code == 403
    assert client.get("/api/v1/core/academics/classes", headers=accountant_headers).status_code == 403
    assert client.post("/api/v1/core/attendance/bulk", json={"records": []}, headers=accountant_headers).status_code == 403
    assert client.get("/api/v1/core/assignments", headers=accountant_headers).status_code == 403
    assert client.get("/api/v1/reports/export/csv?report_type=students", headers=accountant_headers).status_code == 403
    assert client.get("/api/v1/reports/export/csv?report_type=admissions", headers=accountant_headers).status_code == 403
    # ACCOUNTANT preserves finance & HR access
    assert client.get("/api/v1/core/finance/fee-structures", headers=accountant_headers).status_code == 200
    assert client.get("/api/v1/core/hr/salary-slips", headers=accountant_headers).status_code == 200
    assert client.get("/api/v1/reports/export/csv?report_type=financial", headers=accountant_headers).status_code == 200

    # 3. TEACHER blocked from finance, HR, academic/timetable/operations mutations, and financial/HR exports
    assert client.get("/api/v1/core/finance/invoices", headers=teacher_headers).status_code == 403
    assert client.get("/api/v1/core/hr/salary-slips", headers=teacher_headers).status_code == 403
    assert client.post("/api/v1/core/academics/years", json={"name": "2028-2029"}, headers=teacher_headers).status_code == 403
    assert client.post("/api/v1/core/timetable/publish", json={"section_id": "sec-10a"}, headers=teacher_headers).status_code == 403
    assert client.get("/api/v1/reports/export/csv?report_type=financial", headers=teacher_headers).status_code == 403
    assert client.get("/api/v1/reports/export/csv?report_type=hr", headers=teacher_headers).status_code == 403
    # TEACHER preserves teaching permissions
    assert client.get("/api/v1/core/students", headers=teacher_headers).status_code == 200
    assert client.get("/api/v1/core/assignments", headers=teacher_headers).status_code == 200
    assert client.get("/api/v1/reports/export/csv?report_type=academic", headers=teacher_headers).status_code == 200

    # 4. ADMIN & SUPER_ADMIN preserve administrative access
    assert client.get("/api/v1/core/admissions/enquiries", headers=admin_headers).status_code == 200
    assert client.get("/api/v1/core/staff", headers=admin_headers).status_code == 200
    assert client.get("/api/v1/reports/export/csv?report_type=admissions", headers=admin_headers).status_code == 200
    assert client.get("/api/v1/core/finance/reconcile", headers=super_headers).status_code == 200


def test_student_a_vs_student_b_ownership_and_no_fallback(client: TestClient, db):
    # Student A matches stu-aryan-01 by exact ID
    _ensure_student_user(db, "stu-aryan-01", "aryan.exact@campusconnect.edu", "Aryan Exact")
    # Student B matches stu-meera-02 by exact ID
    _ensure_student_user(db, "stu-meera-02", "meera.exact@campusconnect.edu", "Meera Exact")
    # Fuzzy-name impostor: same full_name as Aryan Sharma but different ID and email -> MUST get 403!
    _ensure_student_user(db, "usr-fuzzy-impostor", "impostor.aryan@campusconnect.edu", "Aryan Sharma")
    # Genuinely unlinked student account (no matching Student row by ID or email) -> MUST get 403!
    _ensure_student_user(db, "usr-unlinked-student", "unlinked.student@campusconnect.edu", "Unlinked Student")

    headers_a = _login_headers(client, "aryan.exact@campusconnect.edu", "StudentPass123!")
    headers_impostor = _login_headers(client, "impostor.aryan@campusconnect.edu", "StudentPass123!")
    headers_unlinked = _login_headers(client, "unlinked.student@campusconnect.edu", "StudentPass123!")
    headers_demo = _login_headers(client, "student@campusconnect.edu", "Student123!")

    # Student A accesses their own records cleanly
    assert client.get("/api/v1/core/students/stu-aryan-01", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/students/stu-aryan-01/360", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/students/stu-aryan-01/performance-report", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/attendance/student-history?studentId=stu-aryan-01", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/students/stu-aryan-01/submissions", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/examinations/report-card/stu-aryan-01", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/examinations/students/stu-aryan-01/marks", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/finance/invoices?student_id=stu-aryan-01", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/finance/invoices/inv-001", headers=headers_a).status_code == 200
    assert client.get("/api/v1/core/documents?studentId=stu-aryan-01", headers=headers_a).status_code == 200

    # Student A CANNOT access Student B's records across any endpoint
    assert client.get("/api/v1/core/students/stu-meera-02", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/students/stu-meera-02/360", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/students/stu-meera-02/performance-report", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/attendance/student-history?studentId=stu-meera-02", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/students/stu-meera-02/submissions", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/examinations/report-card/stu-meera-02", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/examinations/students/stu-meera-02/marks", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/finance/invoices?student_id=stu-meera-02", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/documents?studentId=stu-meera-02", headers=headers_a).status_code == 403

    # Student A cannot submit homework or upload a document on behalf of Student B
    assert client.post(
        "/api/v1/core/assignments/asgn-01/submit",
        json={"student_id": "stu-meera-02", "submission_text": "Impersonated"},
        headers=headers_a
    ).status_code == 403
    assert client.post(
        "/api/v1/core/documents/upload",
        json={"student_id": "stu-meera-02", "title": "Fake Doc", "category": "ACADEMIC"},
        headers=headers_a
    ).status_code == 403

    # Student B's document cannot be downloaded or deleted by Student A
    DOCUMENTS.append({
        "id": "doc-meera-secret",
        "student_id": "stu-meera-02",
        "studentId": "stu-meera-02",
        "title": "Meera Secret Transcript",
        "category": "ACADEMIC",
        "has_signed_copy": True,
    })
    assert client.get("/api/v1/core/documents/doc-meera-secret/download", headers=headers_a).status_code == 403
    assert client.get("/api/v1/core/documents/doc-meera-secret/download-signed", headers=headers_a).status_code == 403
    assert client.delete("/api/v1/core/documents/doc-meera-secret", headers=headers_a).status_code == 403

    # Seeded demo student cannot access other students' records
    assert client.get("/api/v1/core/students/stu-aryan-01", headers=headers_demo).status_code == 403
    assert client.get("/api/v1/core/students/stu-meera-02", headers=headers_demo).status_code == 403

    # Fuzzy-name impostor and genuinely unlinked student must get 403 (no STUDENTS[0] fallback)
    for bad_headers in (headers_impostor, headers_unlinked):
        assert client.get("/api/v1/core/students/stu-aryan-01", headers=bad_headers).status_code == 403
        assert client.get("/api/v1/core/attendance/student-history", headers=bad_headers).status_code == 403
        assert client.get("/api/v1/core/examinations/report-card/stu-aryan-01", headers=bad_headers).status_code == 403
        assert client.get("/api/v1/core/documents", headers=bad_headers).status_code == 403


def test_message_recipient_cross_campus_and_registration_fixes(client: TestClient, db):
    teacher_headers = _login_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    accountant_headers = _login_headers(client, "accountant@campusconnect.edu", "Finance123!")

    # 1. Message recipient ownership on mark-as-read
    teacher_user = db.query(User).filter(User.email == "teacher@campusconnect.edu").first()
    accountant_user = db.query(User).filter(User.email == "accountant@campusconnect.edu").first()
    msg_id = f"msg-sec-{uuid.uuid4().hex[:8]}"
    db.add(DirectMessage(
        id=msg_id,
        campus_id=teacher_user.default_campus_id or "c-downtown-01",
        sender_id=accountant_user.id,
        sender_name=accountant_user.full_name,
        sender_role="ACCOUNTANT",
        recipient_id=teacher_user.id,
        recipient_name=teacher_user.full_name,
        subject="Private Recipient Check",
        body="Only teacher should mark this read.",
        is_read=False,
    ))
    db.commit()

    assert client.put(f"/api/v1/communication/messages/{msg_id}/read", headers=accountant_headers).status_code == 403
    assert client.put(f"/api/v1/communication/messages/{msg_id}/read", headers=teacher_headers).status_code == 200

    # 2. Cross-campus X-Campus-Id must return 403 for unaffiliated campus
    res_cross = client.get(
        "/api/v1/reports/academic",
        headers={**teacher_headers, "X-Campus-Id": "c-unauthorized-campus"}
    )
    assert res_cross.status_code == 403

    # 3. Public registration assigns active STUDENT role (never decommissioned PARENT) and can log in
    reg_email = f"newreg.{uuid.uuid4().hex[:6]}@campusconnect.edu"
    res_reg = client.post("/api/v1/auth/register", json={
        "email": reg_email,
        "password": "NewUserPass123!",
        "full_name": "Registered Student",
    })
    assert res_reg.status_code == 201
    assert res_reg.json()["user"]["roles"] == ["STUDENT"]

    res_login = client.post("/api/v1/auth/login", json={
        "email": reg_email,
        "password": "NewUserPass123!",
    })
    assert res_login.status_code == 200


def _ensure_campus_user(
    db,
    user_id: str,
    email: str,
    full_name: str,
    role_name: str,
    campus_id: str,
    extra_campus_ids: list[str] | None = None,
    password: str = "CampusPass123!",
) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        return user
    role = db.query(Role).filter(Role.name == role_name).first()
    user = User(
        id=user_id,
        organization_id="org-nuvox-01",
        email=email,
        password_hash=get_password_hash(password),
        full_name=full_name,
        status="ACTIVE",
        is_active=True,
        default_campus_id=campus_id,
    )
    db.add(user)
    db.flush()
    if role:
        db.add(UserRole(user_id=user.id, role_id=role.id))
    db.add(UserCampus(user_id=user.id, campus_id=campus_id, is_primary=True))
    for ec in (extra_campus_ids or []):
        db.add(UserCampus(user_id=user.id, campus_id=ec, is_primary=False))
    db.commit()
    return user


def test_cross_campus_isolation_and_multi_campus_affiliations(client: TestClient, db):
    if not db.query(Campus).filter(Campus.id == "c-north-02").first():
        db.add(Campus(
            id="c-north-02",
            organization_id="org-nuvox-01",
            name="North Campus",
            code="NORTH02",
            city="Northville",
            state="NY",
            address="200 North Ave",
            phone="+1 555-0200",
            email="north@campusconnect.edu",
            is_active=True,
        ))
        db.commit()

    # Seed Campus B student, teacher, and invoice in memory/DB
    if not any(s.get("id") == "stu-campus-b-01" for s in STUDENTS):
        STUDENTS.append({
            "id": "stu-campus-b-01",
            "campus_id": "c-north-02",
            "campusId": "c-north-02",
            "admission_number": "ADM-NORTH-0001",
            "roll_number": "201",
            "first_name": "Nikhil",
            "last_name": "Verma",
            "full_name": "Nikhil Verma",
            "email": "nikhil.verma@campusconnect.edu",
            "class_id": "class-gr10",
            "class_name": "Grade 10",
            "section_id": "sec-10a",
            "section_name": "Section A",
            "status": "ACTIVE",
        })
    if not any(i.get("id") == "inv-campus-b-01" for i in INVOICES):
        INVOICES.append({
            "id": "inv-campus-b-01",
            "campus_id": "c-north-02",
            "campusId": "c-north-02",
            "invoice_number": "INV-NORTH-001",
            "student_id": "stu-campus-b-01",
            "student_name": "Nikhil Verma",
            "subtotal": 1200.0,
            "discount": 0.0,
            "total": 1200.0,
            "paid": 0.0,
            "balance": 1200.0,
            "due_date": "2026-12-31",
            "status": "ISSUED",
        })
    _ensure_campus_user(
        db,
        "usr-teacher-north-01",
        "teacher.north@campusconnect.edu",
        "North Campus Teacher",
        "TEACHER",
        "c-north-02",
    )
    _ensure_campus_user(
        db,
        "usr-admin-multi-01",
        "admin.multi@campusconnect.edu",
        "Multi Campus Admin",
        "ADMIN",
        "c-downtown-01",
        extra_campus_ids=["c-north-02"],
    )

    admin_a_headers = _login_headers(client, "admin@campusconnect.edu", "Admin123!")
    teacher_a_headers = _login_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    accountant_a_headers = _login_headers(client, "accountant@campusconnect.edu", "Finance123!")
    super_headers = _login_headers(client, "superadmin@campusconnect.edu", "Admin123!")
    multi_admin_headers = _login_headers(client, "admin.multi@campusconnect.edu", "CampusPass123!")

    # 1. Campus A Admin cannot access Campus B records or override via query/body/header
    assert client.get("/api/v1/core/students/stu-campus-b-01", headers=admin_a_headers).status_code == 403
    assert client.get("/api/v1/core/finance/invoices/inv-campus-b-01", headers=admin_a_headers).status_code == 403
    assert client.get("/api/v1/core/examinations/report-card/stu-campus-b-01", headers=admin_a_headers).status_code == 403
    assert client.get("/api/v1/core/staff?campus_id=c-north-02", headers=admin_a_headers).status_code == 403
    assert client.post(
        "/api/v1/core/academics/classes",
        json={"name": "Rogue Campus Class", "campus_id": "c-north-02"},
        headers=admin_a_headers,
    ).status_code == 403
    assert client.post(
        "/api/v1/core/staff",
        json={"email": f"rogue.{uuid.uuid4().hex[:6]}@campusconnect.edu", "full_name": "Rogue", "campus_id": "c-north-02"},
        headers=admin_a_headers,
    ).status_code == 403

    # 2. Campus A Teacher cannot access Campus B student records
    assert client.get("/api/v1/core/students/stu-campus-b-01", headers=teacher_a_headers).status_code == 403
    assert client.get("/api/v1/core/examinations/students/stu-campus-b-01/marks", headers=teacher_a_headers).status_code == 403
    assert client.get("/api/v1/core/attendance/student-history?studentId=stu-campus-b-01", headers=teacher_a_headers).status_code == 403

    # 3. Campus A Accountant cannot access Campus B finance/HR or aggregate Campus B staff in payroll preview
    assert client.get("/api/v1/core/finance/invoices/inv-campus-b-01", headers=accountant_a_headers).status_code == 403
    assert client.get(
        "/api/v1/core/finance/invoices",
        headers={**accountant_a_headers, "X-Campus-Id": "c-north-02"},
    ).status_code == 403
    assert client.get(
        "/api/v1/core/finance/reconcile",
        headers={**accountant_a_headers, "X-Campus-Id": "c-north-02"},
    ).status_code == 403
    assert client.get(
        "/api/v1/core/hr/payroll/preview?month=11&year=2026&campus_id=c-north-02",
        headers=accountant_a_headers,
    ).status_code == 403
    payroll_a = client.get("/api/v1/core/hr/payroll/preview?month=11&year=2026", headers=accountant_a_headers)
    assert payroll_a.status_code == 200
    assert all(
        item.get("staff_id") != "usr-teacher-north-01"
        for item in payroll_a.json()["data"]["staff_preview"]
    )

    # 4. Unauthorized X-Campus-Id header rejected consistently across Core ERP modules
    for path in (
        "/api/v1/core/staff",
        "/api/v1/core/academics/classes",
        "/api/v1/core/timetable",
        "/api/v1/core/attendance/records",
        "/api/v1/core/assignments",
        "/api/v1/core/examinations",
        "/api/v1/core/documents",
        "/api/v1/core/finance/invoices",
        "/api/v1/core/hr/salary-slips",
        "/api/v1/core/operations/library/books",
    ):
        assert client.get(path, headers={**admin_a_headers, "X-Campus-Id": "c-north-02"}).status_code == 403

    # 5. Legitimate multi-campus UserCampus affiliation works for affiliated campuses, 403 for unaffiliated
    assert client.get(
        "/api/v1/core/students/stu-campus-b-01",
        headers={**multi_admin_headers, "X-Campus-Id": "c-north-02"},
    ).status_code == 200
    assert client.get(
        "/api/v1/core/staff?campus_id=c-north-02",
        headers=multi_admin_headers,
    ).status_code == 200
    assert client.get(
        "/api/v1/core/staff?campus_id=c-unaffiliated-99",
        headers=multi_admin_headers,
    ).status_code == 403

    # 6. Legitimate SUPER_ADMIN cross-campus access preserved
    assert client.get(
        "/api/v1/core/students",
        headers={**super_headers, "X-Campus-Id": "c-north-02"},
    ).status_code == 200
    assert client.get(
        "/api/v1/core/staff?campus_id=c-north-02",
        headers=super_headers,
    ).status_code == 200
    assert client.get(
        "/api/v1/core/finance/invoices/inv-campus-b-01",
        headers=super_headers,
    ).status_code == 200
    super_payroll_b = client.get(
        "/api/v1/core/hr/payroll/preview?month=11&year=2026&campus_id=c-north-02",
        headers=super_headers,
    )
    assert super_payroll_b.status_code == 200
    assert any(
        item.get("staff_id") == "usr-teacher-north-01"
        for item in super_payroll_b.json()["data"]["staff_preview"]
    )


def test_student_creation_permissions_all_five_roles(client: TestClient):
    super_headers = _login_headers(client, "superadmin@campusconnect.edu", "Admin123!")
    admin_headers = _login_headers(client, "admin@campusconnect.edu", "Admin123!")
    teacher_headers = _login_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    student_headers = _login_headers(client, "student@campusconnect.edu", "Student123!")
    accountant_headers = _login_headers(client, "accountant@campusconnect.edu", "Finance123!")

    for idx, hdrs in enumerate((super_headers, admin_headers)):
        res = client.post(
            "/api/v1/core/students",
            json={
                "firstName": f"Allowed{idx}",
                "lastName": "Student",
                "classGrade": "Grade 10",
                "section": "A",
                "email": f"allowed.stu.{uuid.uuid4().hex[:6]}@campusconnect.edu",
            },
            headers=hdrs,
        )
        assert res.status_code == 201

    for hdrs in (teacher_headers, student_headers, accountant_headers):
        res = client.post(
            "/api/v1/core/students",
            json={
                "firstName": "Blocked",
                "lastName": "Student",
                "classGrade": "Grade 10",
                "section": "A",
                "email": f"blocked.stu.{uuid.uuid4().hex[:6]}@campusconnect.edu",
            },
            headers=hdrs,
        )
        assert res.status_code == 403
