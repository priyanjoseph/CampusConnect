import pytest

def test_login_all_8_roles(client):
    active_accounts = [
        ("superadmin@campusconnect.edu", "Admin123!", "SUPER_ADMIN"),
        ("admin@campusconnect.edu", "Admin123!", "ADMIN"),
        ("teacher@campusconnect.edu", "Teacher123!", "TEACHER"),
        ("student@campusconnect.edu", "Student123!", "STUDENT"),
        ("accountant@campusconnect.edu", "Finance123!", "ACCOUNTANT"),
    ]

    for email, pwd, expected_role in active_accounts:
        res = client.post("/api/v1/auth/login", json={"email": email, "password": pwd})
        assert res.status_code == 200, f"Failed login for {email}: {res.text}"
        data = res.json()
        assert "access_token" in data
        assert expected_role in data["user"]["roles"], f"Role {expected_role} not found in {data['user']['roles']} for {email}"

    decommissioned_accounts = [
        ("principal@campusconnect.edu", "Admin123!"),
        ("parent@campusconnect.edu", "Parent123!"),
        ("hr@campusconnect.edu", "Hr123!"),
    ]
    for email, pwd in decommissioned_accounts:
        res = client.post("/api/v1/auth/login", json={"email": email, "password": pwd})
        assert res.status_code == 403, f"Expected 403 Forbidden for decommissioned role {email}"
        assert "decommissioned" in res.json()["detail"].lower()

def test_invitation_endpoints_removed(client):
    res1 = client.post("/api/v1/auth/invite", json={"email": "test@test.com", "role_name": "TEACHER"})
    assert res1.status_code in [404, 405]
    
    res2 = client.post("/api/v1/auth/activate", json={"token": "abc", "email": "test@test.com", "full_name": "Test", "password": "Password123!"})
    assert res2.status_code in [404, 405]

def test_rbac_creation_matrix(client):
    # 1. Admin logs in
    admin_login = client.post("/api/v1/auth/login", json={"email": "admin@campusconnect.edu", "password": "Admin123!"})
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Admin CAN create TEACHER
    teacher_email = "test.teacher.rbac@campusconnect.edu"
    create_teacher_res = client.post(
        "/api/v1/users/create",
        headers=admin_headers,
        json={"email": teacher_email, "full_name": "Test RBAC Teacher", "role_name": "TEACHER"}
    )
    assert create_teacher_res.status_code in [201, 400]

    # Admin CANNOT create SUPER_ADMIN (403)
    create_sa_res = client.post(
        "/api/v1/users/create",
        headers=admin_headers,
        json={"email": "hacker.sa@campusconnect.edu", "full_name": "Hacker SA", "role_name": "SUPER_ADMIN"}
    )
    assert create_sa_res.status_code == 403

    # 2. Teacher logs in
    teacher_login = client.post("/api/v1/auth/login", json={"email": "teacher@campusconnect.edu", "password": "Teacher123!"})
    assert teacher_login.status_code == 200
    teacher_token = teacher_login.json()["access_token"]
    teacher_headers = {"Authorization": f"Bearer {teacher_token}"}

    # Teacher CANNOT create ADMIN (403)
    t_create_admin = client.post(
        "/api/v1/users/create",
        headers=teacher_headers,
        json={"email": "teacher.elevate@campusconnect.edu", "full_name": "Fake Admin", "role_name": "ADMIN"}
    )
    assert t_create_admin.status_code == 403

    # Teacher cannot provision parents (decommissioned endpoint returning 410 Gone)
    p_email = "unique.parent.rbac@campusconnect.edu"
    s_email = "unique.student.rbac@campusconnect.edu"
    prov_res = client.post(
        "/api/v1/users/provision-student-parent",
        headers=teacher_headers,
        json={
            "parent_email": p_email,
            "parent_name": "Test RBAC Parent",
            "student_email": s_email,
            "student_name": "Test RBAC Student",
            "class_name": "Grade 10",
            "section": "B"
        }
    )
    assert prov_res.status_code == 410
