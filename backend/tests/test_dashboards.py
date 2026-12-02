import pytest

def test_super_admin_dashboard(client):
    login = client.post("/api/v1/auth/login", json={"email": "superadmin@nuvox.edu", "password": "Admin123!"})
    token = login.json()["access_token"]

    res = client.get("/api/v1/dashboard/super-admin", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["total_campuses"] >= 3
    assert data["total_students"] > 0
    assert len(data["campuses"]) >= 3


def test_school_admin_dashboard(client):
    login = client.post("/api/v1/auth/login", json={"email": "admin@campusconnect.edu", "password": "Admin123!"})
    token = login.json()["access_token"]

    res = client.get(
        "/api/v1/dashboard/school-admin",
        headers={"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["campus_id"] == "c-downtown-01"
    assert data["today_attendance_pct"] > 0


def test_teacher_dashboard(client):
    login = client.post("/api/v1/auth/login", json={"email": "teacher@campusconnect.edu", "password": "Teacher123!"})
    token = login.json()["access_token"]

    res = client.get(
        "/api/v1/dashboard/teacher",
        headers={"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["today_timetable"]) > 0
    assert len(data["assigned_classes"]) > 0


def test_parent_role_decommissioned(client):
    """
    Parent role has been permanently decommissioned.
    Access to parent dashboard or login must return 403 Forbidden.
    """
    login = client.post("/api/v1/auth/login", json={"email": "parent@campusconnect.edu", "password": "Parent123!"})
    assert login.status_code == 403
    assert "decommissioned" in login.json()["detail"].lower()


def test_accountant_dashboard(client):
    login = client.post("/api/v1/auth/login", json={"email": "accountant@nuvox.edu", "password": "Finance123!"})
    token = login.json()["access_token"]

    res = client.get(
        "/api/v1/dashboard/finance-hr",
        headers={"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["total_fee_collected_mtd"] > 0
    assert len(data["recent_transactions"]) > 0
    assert data["staff_payroll_processed_pct"] == 100.0

