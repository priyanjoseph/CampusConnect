import pytest

def test_super_admin_lists_all_campuses(client):
    login = client.post("/api/v1/auth/login", json={
        "email": "superadmin@nuvox.edu",
        "password": "Admin123!"
    })
    token = login.json()["access_token"]

    res = client.get("/api/v1/campuses", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    campuses = res.json()
    assert len(campuses) >= 3
    codes = [c["code"] for c in campuses]
    assert "CAMPUS-DT" in codes or "NUVOX-DT" in codes
    assert "CAMPUS-NF" in codes or "NUVOX-NF" in codes
    assert "CAMPUS-WR" in codes or "NUVOX-WR" in codes


def test_super_admin_creates_campus(client):
    login = client.post("/api/v1/auth/login", json={
        "email": "superadmin@campusconnect.edu",
        "password": "Admin123!"
    })
    token = login.json()["access_token"]

    new_campus = {
        "name": "CampusConnect Pacific Coast Campus",
        "code": "CAMPUS-PC",
        "city": "San Francisco",
        "state": "California",
        "address": "900 Bay Street",
        "phone": "+1 (415) 555-0988",
        "email": "pacific@campusconnect.edu",
        "timezone": "America/Los_Angeles",
        "status": "ACTIVE"
    }
    res = client.post("/api/v1/campuses", json=new_campus, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 201
    assert res.json()["code"] == "CAMPUS-PC"


def test_teacher_forbidden_to_create_campus(client):
    login = client.post("/api/v1/auth/login", json={
        "email": "teacher@nuvox.edu",
        "password": "Teacher123!"
    })
    token = login.json()["access_token"]

    new_campus = {
        "name": "Unauthorized Campus",
        "code": "NUVOX-UA",
        "city": "Dallas",
        "state": "Texas",
        "address": "123 Test",
        "phone": "+1 555-1234",
        "email": "test@nuvox.edu"
    }
    res = client.post("/api/v1/campuses", json=new_campus, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 403

