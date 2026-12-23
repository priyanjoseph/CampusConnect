import pytest
from fastapi.testclient import TestClient

def get_auth_headers(client: TestClient, email="admin@campusconnect.edu", password="Admin123!"):
    login = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": password
    })
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_phase2_academics_classes_and_subjects(client: TestClient):
    headers = get_auth_headers(client)
    res_classes = client.get("/api/v1/core/academics/classes", headers=headers)
    assert res_classes.status_code == 200
    classes = res_classes.json()["data"]
    assert len(classes) >= 1
    assert classes[0]["code"] == "GR10"
    assert len(classes[0]["sections"]) >= 1

    res_subj = client.get("/api/v1/core/academics/subjects", headers=headers)
    assert res_subj.status_code == 200
    assert len(res_subj.json()["data"]) >= 3

def test_phase2_admissions_workflow(client: TestClient):
    headers = get_auth_headers(client)
    # 1. Enquiry
    enq_payload = {
        "candidate_name": "Oliver Queen",
        "parent_name": "Moira Queen",
        "email": "mqueen@example.com",
        "phone": "+1 555-0811",
        "grade_applying": "Grade 10",
        "source": "WEBSITE"
    }
    res_enq = client.post("/api/v1/core/admissions/enquiries", json=enq_payload)
    assert res_enq.status_code == 201
    assert res_enq.json()["data"]["candidate_name"] == "Oliver Queen"

    # 2. Get applications
    res_apps = client.get("/api/v1/core/admissions/applications", headers=headers)
    assert res_apps.status_code == 200
    apps = res_apps.json()["data"]
    assert len(apps) >= 1

    # 3. Update status to ENROLLED
    app_id = apps[0]["id"]
    res_enroll = client.patch(f"/api/v1/core/admissions/applications/{app_id}/status", json={"status": "ENROLLED"}, headers=headers)
    assert res_enroll.status_code == 200
    assert res_enroll.json()["data"]["status"] == "ENROLLED"
    assert res_enroll.json()["data"]["enrolled_student_id"] is not None

def test_phase2_students_and_staff_directory(client: TestClient):
    headers = get_auth_headers(client)
    # Students
    res_stu = client.get("/api/v1/core/students", headers=headers)
    assert res_stu.status_code == 200
    students = res_stu.json()["data"]
    assert len(students) >= 2
    assert any(s["first_name"] == "Aryan" for s in students)

    # Staff
    res_staff = client.get("/api/v1/core/staff", headers=headers)
    assert res_staff.status_code == 200
    staff = res_staff.json()["data"]
    assert len(staff) >= 1
    assert any("Sarah" in s["full_name"] for s in staff)

def test_phase2_timetable_and_attendance(client: TestClient):
    teacher_headers = get_auth_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    # Timetable
    res_tt = client.get("/api/v1/core/timetable?section_id=sec-10a", headers=teacher_headers)
    assert res_tt.status_code == 200
    assert len(res_tt.json()["data"]) >= 1

    # Record bulk attendance
    att_payload = {
        "section_id": "sec-10a",
        "records": [
            {"student_id": "stu-aryan-01", "status": "PRESENT", "remarks": "On time"},
            {"student_id": "stu-rohan-03", "status": "PRESENT", "remarks": "Late bus"}
        ]
    }
    res_att = client.post("/api/v1/core/attendance/bulk", json=att_payload, headers=teacher_headers)
    assert res_att.status_code == 200
    assert res_att.json()["count"] == 2

def test_phase2_assignments_and_examinations(client: TestClient):
    teacher_headers = get_auth_headers(client, "teacher@campusconnect.edu", "Teacher123!")
    # Create assignment
    asgn_payload = {
        "section_id": "sec-10a",
        "title": "Quantum Mechanics Wave Functions",
        "subject_name": "Physics & Laboratory",
        "description": "Calculate probability densities for hydrogen orbitals.",
        "max_marks": 100.0,
        "due_date": "2026-11-30T23:59:00Z"
    }
    res_asgn = client.post("/api/v1/core/assignments", json=asgn_payload, headers=teacher_headers)
    assert res_asgn.status_code == 201
    assert res_asgn.json()["data"]["title"] == "Quantum Mechanics Wave Functions"

    # Exams
    res_exams = client.get("/api/v1/core/examinations", headers=teacher_headers)
    assert res_exams.status_code == 200
    assert len(res_exams.json()["data"]) >= 1

    # Student marks
    res_marks = client.get("/api/v1/core/examinations/students/stu-aryan-01/marks", headers=teacher_headers)
    assert res_marks.status_code == 200
    marks = res_marks.json()["data"]
    assert len(marks) >= 3
    assert any(m["grade"] == "A+" for m in marks)

def test_phase2_finance_payment_idempotency(client: TestClient):
    accountant_headers = get_auth_headers(client, "accountant@campusconnect.edu", "Finance123!")
    # Invoices
    res_inv = client.get("/api/v1/core/finance/invoices?student_id=stu-aryan-01", headers=accountant_headers)
    assert res_inv.status_code == 200
    inv = res_inv.json()["data"][0]

    # Process payment
    txn_ref = "TXN-TEST-123456"
    pay_payload = {
        "invoice_id": inv["id"],
        "amount": 500.00,
        "payment_method": "ONLINE_CARD",
        "transaction_reference": txn_ref
    }
    res_pay1 = client.post("/api/v1/core/finance/payments", json=pay_payload, headers=accountant_headers)
    assert res_pay1.status_code == 200
    assert res_pay1.json()["data"]["status"] == "SUCCESS"

    # Idempotency check: sending same reference must not double charge
    res_pay2 = client.post("/api/v1/core/finance/payments", json=pay_payload, headers=accountant_headers)
    assert res_pay2.status_code == 200
    assert "already processed" in res_pay2.json()["message"]

def test_phase2_hr_and_operations(client: TestClient):
    admin_headers = get_auth_headers(client, "admin@campusconnect.edu", "Admin123!")
    super_headers = get_auth_headers(client, "superadmin@campusconnect.edu", "Admin123!")
    # Payroll
    res_hr = client.get("/api/v1/core/hr/salary-slips", headers=admin_headers)
    assert res_hr.status_code == 200
    assert len(res_hr.json()["data"]) >= 1

    # Operations: Library, Transport, Inventory (un-scoped static items fail closed for non-SUPER_ADMIN, accessible to SUPER_ADMIN)
    res_lib_admin = client.get("/api/v1/core/operations/library", headers=admin_headers)
    assert res_lib_admin.status_code == 200
    assert res_lib_admin.json()["data"] == []

    res_lib = client.get("/api/v1/core/operations/library", headers=super_headers)
    assert res_lib.status_code == 200
    assert len(res_lib.json()["data"]) >= 2

    res_tr = client.get("/api/v1/core/operations/transport", headers=super_headers)
    assert res_tr.status_code == 200
    assert len(res_tr.json()["data"]) >= 1

    res_inv = client.get("/api/v1/core/operations/inventory", headers=super_headers)
    assert res_inv.status_code == 200
    assert len(res_inv.json()["data"]) >= 2

