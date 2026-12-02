import pytest

def test_teacher_cannot_access_finance_dashboard(client):
    login = client.post("/api/v1/auth/login", json={"email": "teacher@nuvox.edu", "password": "Teacher123!"})
    token = login.json()["access_token"]

    res = client.get(
        "/api/v1/dashboard/finance-hr",
        headers={"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}
    )
    assert res.status_code == 403
    assert "Access denied" in res.json()["detail"]


def test_student_cannot_access_school_admin_dashboard(client):
    login = client.post("/api/v1/auth/login", json={"email": "student@campusconnect.edu", "password": "Student123!"})
    token = login.json()["access_token"]

    res = client.get(
        "/api/v1/dashboard/school-admin",
        headers={"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}
    )
    assert res.status_code == 403


def test_accountant_cannot_access_teacher_dashboard(client):
    login = client.post("/api/v1/auth/login", json={"email": "accountant@nuvox.edu", "password": "Finance123!"})
    token = login.json()["access_token"]

    res = client.get(
        "/api/v1/dashboard/teacher",
        headers={"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}
    )
    assert res.status_code == 403


def test_unauthenticated_request_rejected(client):
    res = client.get("/api/v1/dashboard/super-admin")
    assert res.status_code == 401

