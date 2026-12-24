import uuid
from datetime import date
import pytest
from fastapi.testclient import TestClient

from backend.app.core.security import get_password_hash
from backend.app.models.organization import Campus
from backend.app.models.user import User, Role, UserRole, UserCampus
from backend.app.models.erp import (
    ApprovalRequest,
    FeeStructure,
    Invoice,
    Payment,
    StaffMember,
    Student,
    AcademicYear,
    SchoolClass,
)
from backend.app.api.v1.core_erp import FEE_STRUCTURES, PAYMENTS


def _login_headers(client: TestClient, email: str, password: str) -> dict:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _ensure_campus_b(db) -> None:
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


def _ensure_user(db, user_id: str, email: str, full_name: str, role_name: str, campus_id: str, password: str = "CampusPass123!") -> User:
    existing = db.query(User).filter(User.id == user_id).first()
    if existing:
        return existing
    role = db.query(Role).filter(Role.name == role_name).first()
    u = User(
        id=user_id,
        organization_id="org-nuvox-01",
        email=email,
        password_hash=get_password_hash(password),
        full_name=full_name,
        status="ACTIVE",
        is_active=True,
        default_campus_id=campus_id,
    )
    db.add(u)
    db.flush()
    if role:
        db.add(UserRole(user_id=u.id, role_id=role.id))
    db.add(UserCampus(user_id=u.id, campus_id=campus_id, is_primary=True))
    db.commit()
    return u


def test_user_management_campus_isolation_and_role_escalation(client: TestClient, db):
    _ensure_campus_b(db)
    north_user = _ensure_user(
        db,
        "usr-north-target-01",
        "north.target@campusconnect.edu",
        "North Target",
        "TEACHER",
        "c-north-02",
    )

    super_headers = _login_headers(client, "superadmin@campusconnect.edu", "Admin123!")
    admin_headers = _login_headers(client, "admin@campusconnect.edu", "Admin123!")
    teacher_headers = _login_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    student_headers = _login_headers(client, "student@campusconnect.edu", "Student123!")
    accountant_headers = _login_headers(client, "accountant@campusconnect.edu", "Finance123!")

    # Non-admin roles blocked from user listing, role enumeration, status updates, and password resets
    for hdrs in (teacher_headers, student_headers, accountant_headers):
        assert client.get("/api/v1/users", headers=hdrs).status_code == 403
        assert client.get("/api/v1/users/roles", headers=hdrs).status_code == 403
        assert client.put(f"/api/v1/users/{north_user.id}/status", json={"status": "INACTIVE"}, headers=hdrs).status_code == 403
        assert client.post(f"/api/v1/users/{north_user.id}/reset-password", json={}, headers=hdrs).status_code == 403

    # Campus A Admin cannot list Campus B users, create in Campus B, or modify Campus B user
    assert client.get("/api/v1/users?campus_id=c-north-02", headers=admin_headers).status_code == 403
    assert client.post(
        "/api/v1/users/create",
        json={"email": f"cross.{uuid.uuid4().hex[:6]}@campusconnect.edu", "full_name": "Cross", "role_name": "TEACHER", "campus_id": "c-north-02"},
        headers=admin_headers,
    ).status_code == 403
    assert client.post(
        "/api/v1/users/create-student",
        json={
            "full_name": "Cross Stu",
            "email": f"crossstu.{uuid.uuid4().hex[:6]}@campusconnect.edu",
            "admission_number": f"ADM-X-{uuid.uuid4().hex[:5]}",
            "class_name": "Grade 10",
            "section": "Section A",
            "campus_id": "c-north-02",
        },
        headers=teacher_headers,
    ).status_code == 403
    assert client.put(f"/api/v1/users/{north_user.id}/status", json={"status": "INACTIVE"}, headers=admin_headers).status_code == 403
    assert client.post(f"/api/v1/users/{north_user.id}/reset-password", json={}, headers=admin_headers).status_code == 403

    # Decommissioned roles rejected even by SUPER_ADMIN
    for bad_role in ("PRINCIPAL", "HR", "PARENT"):
        assert client.post(
            "/api/v1/users/create",
            json={"email": f"decomm.{uuid.uuid4().hex[:6]}@campusconnect.edu", "full_name": "Decomm", "role_name": bad_role},
            headers=super_headers,
        ).status_code == 400

    # SUPER_ADMIN can list Campus B users and reset Campus B user password
    assert client.get("/api/v1/users?campus_id=c-north-02", headers=super_headers).status_code == 200
    assert client.post(f"/api/v1/users/{north_user.id}/reset-password", json={}, headers=super_headers).status_code == 200


def test_ai_endpoints_authorization_and_confidential_rag_filtering(client: TestClient):
    admin_headers = _login_headers(client, "admin@campusconnect.edu", "Admin123!")
    teacher_headers = _login_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    student_headers = _login_headers(client, "student@campusconnect.edu", "Student123!")
    accountant_headers = _login_headers(client, "accountant@campusconnect.edu", "Finance123!")

    # Student blocked from all predictive, OCR, early-warning, intervention, and AI admin endpoints
    for method, path, body in (
        ("GET", "/api/v1/ai/early-warning", None),
        ("GET", "/api/v1/ai/interventions", None),
        ("POST", "/api/v1/ai/interventions", {"student_id": "stu-aryan-01", "intervention_type": "TUTORING", "target_subject": "Math", "notes": "Extra help"}),
        ("POST", "/api/v1/ai/ocr/process", None),
        ("POST", "/api/v1/ai/ocr/verify", {"document_id": "doc-1", "corrected_fields": {}, "approval_decision": "APPROVED"}),
        ("GET", "/api/v1/ai/predict/admissions", None),
        ("GET", "/api/v1/ai/predict/finance", None),
        ("GET", "/api/v1/ai/admin/stats", None),
    ):
        res = client.get(path, headers=student_headers) if method == "GET" else client.post(path, json=body, headers=student_headers)
        assert res.status_code == 403, f"Expected 403 for student on {method} {path}, got {res.status_code}"

    # Teacher allowed on early-warning & interventions, blocked on finance/admissions/OCR/admin stats
    assert client.get("/api/v1/ai/early-warning", headers=teacher_headers).status_code == 200
    assert client.get("/api/v1/ai/interventions", headers=teacher_headers).status_code == 200
    assert client.get("/api/v1/ai/predict/finance", headers=teacher_headers).status_code == 403
    assert client.get("/api/v1/ai/predict/admissions", headers=teacher_headers).status_code == 403
    assert client.post("/api/v1/ai/ocr/process", headers=teacher_headers).status_code == 403
    assert client.get("/api/v1/ai/admin/stats", headers=teacher_headers).status_code == 403

    # Accountant allowed on finance prediction, blocked on early-warning & admissions
    assert client.get("/api/v1/ai/predict/finance", headers=accountant_headers).status_code == 200
    assert client.get("/api/v1/ai/early-warning", headers=accountant_headers).status_code == 403
    assert client.get("/api/v1/ai/predict/admissions", headers=accountant_headers).status_code == 403

    # Admin allowed on OCR, admissions, stats
    assert client.post("/api/v1/ai/ocr/process", headers=admin_headers).status_code == 200
    assert client.get("/api/v1/ai/predict/admissions", headers=admin_headers).status_code == 200
    assert client.get("/api/v1/ai/admin/stats", headers=admin_headers).status_code == 200

    # Confidential evaluation manual hidden from student/teacher in RAG documents list
    stu_docs = client.get("/api/v1/ai/assistant/documents", headers=student_headers).json()
    assert all("Confidential" not in d["title"] for d in stu_docs)


def test_audit_logs_campuses_and_workflows_cross_campus_protection(client: TestClient, db):
    _ensure_campus_b(db)
    admin_headers = _login_headers(client, "admin@campusconnect.edu", "Admin123!")
    student_headers = _login_headers(client, "student@campusconnect.edu", "Student123!")
    super_headers = _login_headers(client, "superadmin@campusconnect.edu", "Admin123!")

    # Campus A Admin cannot read Campus B audit logs or update Campus B details
    assert client.get("/api/v1/audit-logs?campus_id=c-north-02", headers=admin_headers).status_code == 403
    assert client.put("/api/v1/campuses/c-north-02", json={"city": "Hackville"}, headers=admin_headers).status_code == 403
    assert client.get("/api/v1/audit-logs", headers=admin_headers).status_code == 200

    # Student cannot submit workflow requests
    assert client.post(
        "/api/v1/workflows/submit",
        json={"workflow_type": "LEAVE", "entity_id": "e-1", "entity_title": "Test", "approver_role": "ADMIN"},
        headers=student_headers,
    ).status_code == 403

    # Campus A Admin cannot decide a Campus B approval request
    appr_id = f"appr-north-{uuid.uuid4().hex[:6]}"
    db.add(ApprovalRequest(
        id=appr_id,
        campus_id="c-north-02",
        workflow_type="EXPENSE",
        entity_id="exp-north-1",
        entity_title="North Expense",
        applicant_id="usr-north-app",
        applicant_name="North Applicant",
        current_stage=1,
        total_stages=1,
        status="PENDING",
        approver_role="ADMIN",
    ))
    db.commit()
    assert client.post(f"/api/v1/workflows/{appr_id}/action", json={"action": "APPROVED"}, headers=admin_headers).status_code == 403
    assert client.post(f"/api/v1/workflows/{appr_id}/action", json={"action": "APPROVED"}, headers=super_headers).status_code == 200


def test_database_persistence_across_in_memory_reset_and_rollback(client: TestClient, db, monkeypatch):
    admin_headers = _login_headers(client, "admin@campusconnect.edu", "Admin123!")
    accountant_headers = _login_headers(client, "accountant@campusconnect.edu", "Finance123!")

    # 1. FeeStructure persists in DB and survives clearing FEE_STRUCTURES in-memory cache
    fs_res = client.post(
        "/api/v1/core/finance/fee-structures",
        json={"classGrade": "Grade 10", "feeCategory": "SCIENCE_LAB", "amount": 750.0, "frequency": "ANNUAL"},
        headers=accountant_headers,
    )
    assert fs_res.status_code == 201
    fs_id = fs_res.json()["data"]["id"]
    FEE_STRUCTURES.clear()
    fs_list = client.get("/api/v1/core/finance/fee-structures", headers=accountant_headers)
    assert fs_list.status_code == 200
    assert any(item["id"] == fs_id for item in fs_list.json()["data"])

    # 2. Student creation via /core/students and /users/create-student persists Student rows in DB
    stu_email = f"persist.stu.{uuid.uuid4().hex[:6]}@campusconnect.edu"
    stu_res = client.post(
        "/api/v1/core/students",
        json={"firstName": "Persist", "lastName": "Student", "classGrade": "Grade 10", "section": "A", "email": stu_email},
        headers=admin_headers,
    )
    assert stu_res.status_code == 201
    stu_id = stu_res.json()["data"]["id"]
    assert db.query(Student).filter(Student.id == stu_id).first() is not None

    # 3. Staff creation persists StaffMember row in DB
    staff_email = f"persist.staff.{uuid.uuid4().hex[:6]}@campusconnect.edu"
    staff_res = client.post(
        "/api/v1/core/staff",
        json={"email": staff_email, "first_name": "Persist", "last_name": "Faculty"},
        headers=admin_headers,
    )
    assert staff_res.status_code == 201
    staff_user_id = staff_res.json()["data"]["id"]
    assert db.query(StaffMember).filter(StaffMember.user_id == staff_user_id).first() is not None

    # 4. Payment persists in DB, updates DB Invoice, and stays idempotent even if PAYMENTS cache is cleared
    inv_id = f"inv-db-{uuid.uuid4().hex[:6]}"
    inv_num = f"INV-DB-{uuid.uuid4().hex[:6].upper()}"
    db.add(Invoice(
        id=inv_id,
        invoice_number=inv_num,
        student_id=stu_id,
        fee_structure_id=fs_id,
        subtotal=1000.0,
        discount_amount=0.0,
        late_fee=0.0,
        total_amount=1000.0,
        paid_amount=0.0,
        balance_amount=1000.0,
        due_date=date(2026, 12, 31),
        status="PENDING",
    ))
    db.commit()

    txn_ref = f"TXN-DB-{uuid.uuid4().hex[:8]}"
    pay_res = client.post(
        "/api/v1/core/finance/payments",
        json={"invoice_id": inv_id, "amount": 400.0, "payment_method": "ONLINE_CARD", "transaction_reference": txn_ref},
        headers=accountant_headers,
    )
    assert pay_res.status_code == 200
    PAYMENTS.clear()

    # Retry with empty in-memory PAYMENTS must still hit DB idempotency and NOT double charge
    retry_res = client.post(
        "/api/v1/core/finance/payments",
        json={"invoice_id": inv_id, "amount": 400.0, "payment_method": "ONLINE_CARD", "transaction_reference": txn_ref},
        headers=accountant_headers,
    )
    assert retry_res.status_code == 200
    assert "already processed" in retry_res.json()["message"]

    db.expire_all()
    refreshed_inv = db.query(Invoice).filter(Invoice.id == inv_id).first()
    assert float(refreshed_inv.paid_amount) == 400.0
    assert float(refreshed_inv.balance_amount) == 600.0
    assert refreshed_inv.status == "PARTIAL"
    assert db.query(Payment).filter(Payment.transaction_reference == txn_ref).count() == 1

    # 5. Simulated DB commit failure triggers rollback and HTTP 500 instead of silent fake success
    from sqlalchemy.orm import Session as SASession
    rollback_called = {"flag": False}
    orig_rollback = SASession.rollback

    def spy_rollback(self):
        rollback_called["flag"] = True
        return orig_rollback(self)

    def fail_commit(self):
        raise RuntimeError("Simulated DB commit failure")

    monkeypatch.setattr(SASession, "commit", fail_commit)
    monkeypatch.setattr(SASession, "rollback", spy_rollback)

    fail_res = client.post(
        "/api/v1/core/finance/fee-structures",
        json={"classGrade": "Grade 10", "feeCategory": "ROLLBACK_TEST", "amount": 100.0},
        headers=accountant_headers,
    )
    assert fail_res.status_code == 500
    assert rollback_called["flag"] is True


def test_student_user_id_ownership_assignments_and_invoices(client: TestClient, db, monkeypatch):
    from fastapi import HTTPException
    from backend.app.api.v1.core_erp import resolve_student_for_user

    # 1. Existing unlinked student records remain user_id=None (no guessed auto-linking)
    aryan_row = db.query(Student).filter(Student.id == "stu-aryan-01").first()
    if aryan_row:
        assert aryan_row.user_id is None

    # 2. Student linked strictly by Student.user_id (with distinct Student.id and null email) accesses assignments & invoices
    uid = f"usr-stu-uid-{uuid.uuid4().hex[:6]}"
    uemail = f"uid.linked.{uuid.uuid4().hex[:6]}@campusconnect.edu"
    user_obj = _ensure_user(db, uid, uemail, "Linked By UserId", "STUDENT", "c-downtown-01")

    sid = f"stu-uid-{uuid.uuid4().hex[:6]}"
    db.add(Student(
        id=sid,
        campus_id="c-downtown-01",
        user_id=uid,
        admission_number=f"ADM-UID-{uuid.uuid4().hex[:6].upper()}",
        roll_number="501",
        first_name="Linked",
        last_name="Student",
        date_of_birth=date(2010, 1, 1),
        gender="FEMALE",
        email=None,
        class_id="class-gr10",
        section_id="sec-10a",
        admission_date=date.today(),
        status="ACTIVE",
    ))
    db.commit()

    hdrs = _login_headers(client, uemail, "CampusPass123!")
    assert client.get("/api/v1/core/assignments", headers=hdrs).status_code == 200
    assert client.get("/api/v1/core/finance/invoices", headers=hdrs).status_code == 200
    # Still blocked from another student's records
    assert client.get("/api/v1/core/finance/invoices?student_id=stu-aryan-01", headers=hdrs).status_code == 403

    # 3. Unlinked student user (no user_id, id, or email match) gets 403 on assignments & invoices
    unlinked_id = f"usr-stu-unlinked-{uuid.uuid4().hex[:6]}"
    unlinked_email = f"unlinked.uid.{uuid.uuid4().hex[:6]}@campusconnect.edu"
    _ensure_user(db, unlinked_id, unlinked_email, "Aryan Sharma", "STUDENT", "c-downtown-01")
    unlinked_hdrs = _login_headers(client, unlinked_email, "CampusPass123!")
    assert client.get("/api/v1/core/assignments", headers=unlinked_hdrs).status_code == 403
    assert client.get("/api/v1/core/finance/invoices", headers=unlinked_hdrs).status_code == 403

    # 4. Duplicate user_id ownership raises 403
    class _DupQuery:
        def filter(self, *args, **kwargs):
            return self
        def all(self):
            return [
                Student(id="dup-1", campus_id="c-downtown-01", user_id=uid, admission_number="A1", first_name="A", last_name="B", date_of_birth=date(2010,1,1), gender="M", class_id="class-gr10", section_id="sec-10a", admission_date=date.today(), status="ACTIVE"),
                Student(id="dup-2", campus_id="c-downtown-01", user_id=uid, admission_number="A2", first_name="A", last_name="B", date_of_birth=date(2010,1,1), gender="M", class_id="class-gr10", section_id="sec-10a", admission_date=date.today(), status="ACTIVE"),
            ]

    monkeypatch.setattr(db, "query", lambda model: _DupQuery())
    with pytest.raises(HTTPException) as exc_info:
        resolve_student_for_user(user_obj, db)
    assert exc_info.value.status_code == 403
