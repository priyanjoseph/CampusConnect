import pytest

def test_admin_login_success(client):
    res = client.post("/api/v1/auth/admin-login", json={
        "email": "superadmin@campusconnect.edu",
        "password": "Admin123!"
    })
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert "SUPER_ADMIN" in data["user"]["roles"]

def test_school_admin_login_success(client):
    res = client.post("/api/v1/auth/admin-login", json={
        "email": "admin@campusconnect.edu",
        "password": "Admin123!"
    })
    assert res.status_code == 200
    data = res.json()
    assert any(r in data["user"]["roles"] for r in ["ADMIN", "SCHOOL_ADMIN", "SUPER_ADMIN"])

    # Decommissioned principal role must be rejected
    p_res = client.post("/api/v1/auth/admin-login", json={
        "email": "principal@campusconnect.edu",
        "password": "Admin123!"
    })
    assert p_res.status_code == 403

def test_non_admin_login_rejected(client):
    res = client.post("/api/v1/auth/admin-login", json={
        "email": "student@campusconnect.edu",
        "password": "Student123!"
    })
    assert res.status_code == 403
    assert "Administrative authorization required" in res.json()["detail"]

def test_school_admin_cannot_create_super_admin(client):
    login_res = client.post("/api/v1/auth/admin-login", json={
        "email": "admin@campusconnect.edu",
        "password": "Admin123!"
    })
    token = login_res.json()["access_token"]
    res = client.post(
        "/api/v1/users/create",
        json={
            "email": "unauthorized.superadmin@campusconnect.edu",
            "password": "SecurePassword123!",
            "full_name": "Rogue Admin",
            "role_name": "SUPER_ADMIN"
        },
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 403
    assert "not permitted to create users with role 'SUPER_ADMIN'" in res.json()["detail"]

def test_school_admin_cannot_alter_super_admin_status(client):
    login_res = client.post("/api/v1/auth/admin-login", json={
        "email": "admin@campusconnect.edu",
        "password": "Admin123!"
    })
    token = login_res.json()["access_token"]
    res = client.put(
        "/api/v1/users/usr-superadmin-01/status",
        json={"status": "INACTIVE"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 403
    assert "Only a Super Administrator can modify another Super Administrator" in res.json()["detail"]

