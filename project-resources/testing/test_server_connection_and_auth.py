import urllib.request
import urllib.error
import json

BASE_URL_PROXY = "http://127.0.0.1:5173/api/v1"
BASE_URL_DIRECT = "http://127.0.0.1:8000/api/v1"

def http_request(url, method="GET", data=None, headers=None):
    if headers is None:
        headers = {}
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            res_body = response.read().decode("utf-8")
            return response.status, json.loads(res_body) if res_body else {}
    except urllib.error.HTTPError as e:
        res_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(res_body)
        except Exception:
            return e.code, {"raw": res_body}
    except Exception as e:
        raise e

def test_health():
    print("\n--- 1. Testing Health Endpoints ---")
    status, direct_json = http_request(f"{BASE_URL_DIRECT}/health")
    assert status == 200, f"Direct health failed: {status}"
    print(f"PASS: Direct Backend Health: {direct_json['status']} (DB: {direct_json['database']})")

    status, proxy_json = http_request(f"{BASE_URL_PROXY}/health")
    assert status == 200, f"Proxy health failed: {status}"
    print(f"PASS: Vite Proxy Health: {proxy_json['status']} (DB: {proxy_json['database']})")

def test_active_role_logins():
    print("\n--- 2. Testing Active Roles Login via Vite Proxy ---")
    accounts = [
        ("Super Admin", "superadmin@campusconnect.edu", "Admin123!", "SUPER_ADMIN", "/dashboard/super-admin"),
        ("School Admin", "admin@campusconnect.edu", "Admin123!", "ADMIN", "/dashboard/admin"),
        ("Teacher", "teacher@campusconnect.edu", "Teacher123!", "TEACHER", "/dashboard/teacher"),
        ("Student", "student@campusconnect.edu", "Student123!", "STUDENT", "/dashboard/student"),
        ("Accountant", "accountant@campusconnect.edu", "Finance123!", "ACCOUNTANT", "/dashboard/finance"),
    ]

    for label, email, password, expected_role, expected_route in accounts:
        status, data = http_request(
            f"{BASE_URL_PROXY}/auth/login",
            method="POST",
            data={"email": email, "password": password, "remember_me": True}
        )
        assert status == 200, f"Login failed for {label}: {status} {data}"
        
        # Support both wrapped { success: true, data: { ... } } and direct TokenResponse
        auth_data = data.get("data", data)
        access_token = auth_data.get("access_token") or auth_data.get("tokens", {}).get("access_token")
        refresh_token = auth_data.get("refresh_token") or auth_data.get("tokens", {}).get("refresh_token")
        user = auth_data.get("user", {})
        
        assert access_token and refresh_token, f"Tokens missing for {label}"
        assert expected_role in user.get("roles", []), f"Role {expected_role} missing for {label}: {user.get('roles')}"
        
        # Test /auth/me with access token
        headers = {"Authorization": f"Bearer {access_token}"}
        me_status, me_data = http_request(f"{BASE_URL_PROXY}/auth/me", headers=headers)
        assert me_status == 200, f"/auth/me failed for {label}"
        me_user = me_data.get("data", me_data)
        assert me_user.get("email").lower() == email.lower()
        
        print(f"PASS: {label:14} ({email}) -> Roles: {user.get('roles')} -> Target: {expected_route}")

def test_decommissioned_roles():
    print("\n--- 3. Testing Decommissioned Roles Rejection ---")
    decommissioned = [
        ("Principal", "principal@campusconnect.edu", "Admin123!"),
        ("HR Manager", "hr@campusconnect.edu", "Hr123!"),
        ("Parent", "parent@campusconnect.edu", "Parent123!"),
    ]

    for label, email, password in decommissioned:
        status, res = http_request(
            f"{BASE_URL_PROXY}/auth/login",
            method="POST",
            data={"email": email, "password": password}
        )
        assert status == 403, f"Expected 403 for {label}, got {status}"
        detail = res.get("detail", "")
        assert "permanently decommissioned" in detail.lower() or "denied" in detail.lower()
        print(f"PASS: {label:14} correctly blocked with 403 Forbidden: '{detail}'")

def test_invalid_credentials():
    print("\n--- 4. Testing Invalid Credentials & Security ---")
    # Wrong password
    status, res = http_request(
        f"{BASE_URL_PROXY}/auth/login",
        method="POST",
        data={"email": "admin@campusconnect.edu", "password": "WrongPassword999!"}
    )
    assert status == 401, f"Expected 401, got {status}"
    print(f"PASS: Wrong password returned 401 Unauthorized: {res.get('detail')}")

    # Non-existent user
    status, res2 = http_request(
        f"{BASE_URL_PROXY}/auth/login",
        method="POST",
        data={"email": "ghost@nonexistent.edu", "password": "AnyPassword123!"}
    )
    assert status == 401, f"Expected 401, got {status}"
    print(f"PASS: Non-existent account returned 401 Unauthorized: {res2.get('detail')}")

def test_token_expiration_and_refresh():
    print("\n--- 5. Testing Token Lifecycle & Refresh ---")
    status, login_res = http_request(
        f"{BASE_URL_PROXY}/auth/login",
        method="POST",
        data={"email": "teacher@campusconnect.edu", "password": "Teacher123!"}
    )
    auth_data = login_res.get("data", login_res)
    refresh_token = auth_data.get("refresh_token") or auth_data.get("tokens", {}).get("refresh_token")
    
    status, refresh_res = http_request(
        f"{BASE_URL_PROXY}/auth/refresh",
        method="POST",
        data={"refresh_token": refresh_token}
    )
    assert status == 200, f"Token refresh failed: {refresh_res}"
    refreshed_data = refresh_res.get("data", refresh_res)
    assert "access_token" in refreshed_data or "tokens" in refreshed_data
    print("PASS: Token refreshed successfully via /auth/refresh endpoint.")

if __name__ == "__main__":
    test_health()
    test_active_role_logins()
    test_decommissioned_roles()
    test_invalid_credentials()
    test_token_expiration_and_refresh()
    print("\nALL SERVER CONNECTION & AUTHENTICATION TESTS PASSED WITH 100% SUCCESS!")
