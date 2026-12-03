import urllib.request
import urllib.parse
import json
import sys

BASE_URL = "http://127.0.0.1:8000"

def request(method, path, data=None, headers=None):
    url = f"{BASE_URL}{path}"
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)
    
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        
    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            content = resp.read().decode("utf-8")
            status = resp.status
            return status, json.loads(content) if content else {}
    except urllib.error.HTTPError as e:
        content = e.read().decode("utf-8")
        try:
            return e.code, json.loads(content) if content else {}
        except Exception:
            return e.code, {"raw": content}
    except Exception as e:
        print(f"Request error: {e}")
        raise

def test_removed_roles_and_active_roles():
    print("=" * 60)
    print("MANDATORY 8-ROLE AUTHENTICATION & ACCESS CONTROL VERIFICATION")
    print("=" * 60)

    # 1. TEST 5 ACTIVE ROLES MUST SUCCEED
    active_roles = [
        ("SUPER_ADMIN", "superadmin@campusconnect.edu", "Admin123!", "/api/v1/dashboard/super-admin"),
        ("ADMIN", "admin@campusconnect.edu", "Admin123!", "/api/v1/dashboard/admin"),
        ("TEACHER", "teacher@campusconnect.edu", "Teacher123!", "/api/v1/dashboard/teacher"),
        ("STUDENT", "student@campusconnect.edu", "Student123!", None),
        ("ACCOUNTANT", "accountant@campusconnect.edu", "Finance123!", "/api/v1/dashboard/finance-hr"),
    ]

    print("\n--- 1. ACTIVE ROLES LOGIN & DASHBOARD ACCESS ---")
    active_tokens = {}
    for role_name, email, password, test_endpoint in active_roles:
        status, res = request("POST", "/api/v1/auth/login", {"email": email, "password": password})
        print(f"[{role_name}] Login status: {status}")
        assert status == 200, f"Expected 200 for {role_name}, got {status}: {res}"
        token = res["access_token"]
        active_tokens[role_name] = token
        returned_roles = res["user"]["roles"]
        print(f"   Logged in as: {res['user']['full_name']} | Roles: {returned_roles}")
        assert any(r in returned_roles for r in [role_name, "SCHOOL_ADMIN", "ADMIN"]), f"Role mismatch: {returned_roles}"

        # Test dashboard access
        if test_endpoint:
            dash_status, dash_res = request("GET", test_endpoint, None, {"Authorization": f"Bearer {token}"})
            print(f"   Dashboard access ({test_endpoint}): Status {dash_status}")
            assert dash_status == 200, f"Expected 200 for {role_name} dashboard, got {dash_status}: {dash_res}"
        else:
            # Student checks their own submissions
            student_id = res["user"]["id"]
            stu_status, stu_res = request("GET", f"/api/v1/core/students/{student_id}/submissions", None, {"Authorization": f"Bearer {token}"})
            print(f"   Student own submissions access (/api/v1/core/students/{student_id}/submissions): Status {stu_status}")
            assert stu_status == 200, f"Expected 200 for student submissions, got {stu_status}: {stu_res}"

    # 2. TEST 3 DECOMMISSIONED ROLES MUST BE REJECTED
    decommissioned_roles = [
        ("PRINCIPAL", "principal@campusconnect.edu", "Admin123!"),
        ("HR", "hr@campusconnect.edu", "Hr123!"),
        ("PARENT", "parent@campusconnect.edu", "Parent123!"),
    ]

    print("\n--- 2. DECOMMISSIONED ROLES LOGIN REJECTION (PRINCIPAL, HR, PARENT) ---")
    for role_name, email, password in decommissioned_roles:
        status, res = request("POST", "/api/v1/auth/login", {"email": email, "password": password})
        print(f"[{role_name}] Login status: {status} (Expected 403 Forbidden)")
        print(f"   Server response: {res.get('detail')}")
        assert status == 403, f"Expected 403 for decommissioned role {role_name}, got {status}: {res}"
        assert "decommissioned" in str(res.get("detail", "")).lower() or "denied" in str(res.get("detail", "")).lower()

    # 3. TEST USER CREATION DROPDOWNS & ROLE ASSIGNMENTS
    print("\n--- 3. SECURITY: REJECTION OF CREATING DECOMMISSIONED ROLES ---")
    sa_token = active_tokens["SUPER_ADMIN"]
    sa_headers = {"Authorization": f"Bearer {sa_token}"}

    for forbidden_role in ["PRINCIPAL", "HR", "PARENT"]:
        payload = {
            "full_name": f"Test {forbidden_role}",
            "email": f"test.{forbidden_role.lower()}@test.com",
            "role_name": forbidden_role,
            "password": "Password123!"
        }
        status, res = request("POST", "/api/v1/users/create", payload, sa_headers)
        print(f"Attempt to create user with role '{forbidden_role}': Status {status} (Expected 400 or 403)")
        assert status in (400, 403), f"Expected 400 or 403 for {forbidden_role}, got {status}: {res}"

    # 4. TEST DECOMMISSIONED ENDPOINTS
    print("\n--- 4. ENDPOINT ACCESS: /parent AND /provision-student-parent ---")
    status, res = request("POST", "/api/v1/users/provision-student-parent", {}, sa_headers)
    print(f"POST /api/v1/users/provision-student-parent: Status {status} (Expected 410 Gone)")
    assert status == 410, f"Expected 410 Gone, got {status}: {res}"

    print("\n" + "=" * 60)
    print("ALL 8-ROLE VERIFICATION TESTS COMPLETED WITH 100% SUCCESS!")
    print("=" * 60)

if __name__ == "__main__":
    test_removed_roles_and_active_roles()
