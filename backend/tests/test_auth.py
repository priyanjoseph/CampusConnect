import pytest

def test_health_check(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "HEALTHY"
    assert data["database"] == "CONNECTED"


def test_system_info(client):
    res = client.get("/api/v1/system/info")
    assert res.status_code == 200
    data = res.json()
    assert "PHASE 1" in data["phase"]
    assert len(data["stakeholders"]) == 5


@pytest.mark.parametrize("email,password,expected_role", [
    ("superadmin@campusconnect.edu", "Admin123!", "SUPER_ADMIN"),
    ("admin@campusconnect.edu", "Admin123!", "ADMIN"),
    ("teacher@campusconnect.edu", "Teacher123!", "TEACHER"),
    ("student@campusconnect.edu", "Student123!", "STUDENT"),
    ("accountant@campusconnect.edu", "Finance123!", "ACCOUNTANT"),
    ("superadmin@nuvox.edu", "Admin123!", "SUPER_ADMIN"),
    ("admin@nuvox.edu", "Admin123!", "ADMIN"),
    ("teacher@nuvox.edu", "Teacher123!", "TEACHER"),
    ("student@nuvox.edu", "Student123!", "STUDENT"),
    ("accountant@nuvox.edu", "Finance123!", "ACCOUNTANT"),
])
def test_login_all_five_roles(client, email, password, expected_role):
    res = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": password
    })
    assert res.status_code == 200
    body = res.json()
    assert "access_token" in body
    assert "refresh_token" in body
    assert expected_role in body["user"]["roles"]
    assert len(body["user"]["campuses"]) > 0


@pytest.mark.parametrize("email,password", [
    ("principal@campusconnect.edu", "Admin123!"),
    ("parent@campusconnect.edu", "Parent123!"),
    ("hr@campusconnect.edu", "Hr123!"),
    ("principal@nuvox.edu", "Admin123!"),
    ("parent@nuvox.edu", "Parent123!"),
])
def test_decommissioned_roles_login_rejected(client, email, password):
    res = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": password
    })
    assert res.status_code == 403
    assert "decommissioned" in res.json()["detail"].lower()


def test_login_invalid_password(client):
    res = client.post("/api/v1/auth/login", json={
        "email": "superadmin@nuvox.edu",
        "password": "WrongPassword999!"
    })
    assert res.status_code == 401
    assert "Incorrect email" in res.json()["detail"]


def test_get_current_user_me(client):
    login_res = client.post("/api/v1/auth/login", json={
        "email": "teacher@campusconnect.edu",
        "password": "Teacher123!"
    })
    token = login_res.json()["access_token"]

    me_res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    user_data = me_res.json()
    assert user_data["email"] == "teacher@campusconnect.edu"
    assert "TEACHER" in user_data["roles"]


def test_token_refresh(client):
    login_res = client.post("/api/v1/auth/login", json={
        "email": "superadmin@campusconnect.edu",
        "password": "Admin123!"
    })
    refresh_token = login_res.json()["refresh_token"]

    ref_res = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert ref_res.status_code == 200
    data = ref_res.json()
    assert "access_token" in data
    assert "refresh_token" in data

