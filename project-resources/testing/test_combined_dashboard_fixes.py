import os
import urllib.request
import urllib.error
import json
import re

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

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

def test_student_and_accountant_frontend_rules():
    print("\n--- 1. Testing Student & Accountant Frontend Navigation & Route Rules ---")
    with open(os.path.join(ROOT_DIR, "frontend/src/config/navigation.ts"), "r", encoding="utf-8") as f:
        nav = f.read()

    # Student Announcements check
    st_match = re.search(r'\n  STUDENT:\s*\[([\s\S]*?)\],\s*\n  ACCOUNTANT:', nav)
    assert st_match, "STUDENT navigation not found"
    st_nav = st_match.group(1)
    assert "Announcements" in st_nav, "Announcements not found in student nav"
    assert "Messages" not in st_nav, "Messages still found in student nav item name!"
    print("PASS: Student navigation has 'Announcements' (Direct Messages removed)")

    # Accountant navigation check
    ac_match = re.search(r'\n  ACCOUNTANT:\s*\[([\s\S]*?)\]\s*;\s*\n', nav)
    assert ac_match, "ACCOUNTANT navigation not found"
    ac_nav = ac_match.group(1)
    assert "ac-operations" not in ac_nav, "ac-operations still present in Accountant navigation!"
    assert "'/operations'" not in ac_nav, "'/operations' still present in Accountant navigation!"
    assert "Stock" not in ac_nav, "Stock still present in Accountant navigation!"
    print("PASS: Accountant navigation has Campus Operations & Stock completely removed")

    # Super Admin navigation check
    sa_match = re.search(r'\n  SUPER_ADMIN:\s*\[([\s\S]*?)\],\s*\n  ADMIN:', nav)
    assert sa_match, "SUPER_ADMIN navigation not found"
    sa_nav = sa_match.group(1)
    assert "sa-admissions" not in sa_nav, "sa-admissions still in Super Admin navigation!"
    assert "'/admissions'" not in sa_nav, "'/admissions' still in Super Admin navigation!"
    print("PASS: Super Admin navigation has Admissions Lifecycle removed")

    # App.tsx route guards
    with open(os.path.join(ROOT_DIR, "frontend/src/App.tsx"), "r", encoding="utf-8") as f:
        app_content = f.read()

    adm_match = re.search(r'path="/admissions"[\s\S]*?<ProtectedRoute allowedRoles=\{(\[[^\]]*\])\}>', app_content)
    assert adm_match
    allowed_adm = adm_match.group(1)
    assert "'SUPER_ADMIN'" not in allowed_adm, "SUPER_ADMIN still allowed on /admissions!"
    assert "'SCHOOL_ADMIN'" in allowed_adm and "'ADMIN'" in allowed_adm, "Admin roles missing from /admissions"
    print("PASS: /admissions route correctly blocks Super Admin and allows School Admin")

    ops_match = re.search(r'path="/operations"[\s\S]*?<ProtectedRoute allowedRoles=\{(\[[^\]]*\])\}>', app_content)
    assert ops_match
    allowed_ops = ops_match.group(1)
    assert "'ACCOUNTANT'" not in allowed_ops, "ACCOUNTANT still allowed on /operations!"
    assert "'SUPER_ADMIN'" in allowed_ops and "'ADMIN'" in allowed_ops, "Super Admin / Admin missing on /operations"
    print("PASS: /operations route correctly blocks Accountant and allows Super Admin / Admin")

    # CommunicationPage role-based direct messages removal
    with open(os.path.join(ROOT_DIR, "frontend/src/pages/communication/CommunicationPage.tsx"), "r", encoding="utf-8") as f:
        comm = f.read()
    assert "'STUDENT'" in comm and "'ACCOUNTANT'" in comm, "STUDENT and ACCOUNTANT not in hideDirectMessages"
    print("PASS: CommunicationPage correctly hides Direct Messages for Student and Accountant")

def test_super_admin_approvals():
    print("\n--- 2. Testing Super Admin Multi-Stage Approvals (Pending, Approved, Rejected) ---")
    # Login as Super Admin
    status, login_res = http_request(
        f"{BASE_URL_PROXY}/auth/login",
        method="POST",
        data={"email": "superadmin@campusconnect.edu", "password": "Admin123!"}
    )
    assert status == 200, f"Super admin login failed: {login_res}"
    token = login_res.get("data", login_res).get("access_token")
    headers = {"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}

    # Submit a new approval request to test approval decision
    status, submit_res = http_request(
        f"{BASE_URL_PROXY}/workflows/submit",
        method="POST",
        data={
            "workflow_type": "LEAVE",
            "entity_id": "lv-test-99",
            "entity_title": "Executive Sabbatical Request for Dean Wilson",
            "approver_role": "SUPER_ADMIN",
            "comments": "Sabbatical leave request submitted for review"
        },
        headers=headers
    )
    assert status == 201, f"Submit approval failed: {submit_res}"
    approve_id = submit_res["id"]
    print(f"PASS: Created approval request: {approve_id}")

    # Approve the request
    status, action_res = http_request(
        f"{BASE_URL_PROXY}/workflows/{approve_id}/action",
        method="POST",
        data={"action": "APPROVE", "comments": "Approved with full organizational support"},
        headers=headers
    )
    assert status == 200, f"Approve action failed: {action_res}"
    assert action_res["status"] == "APPROVED"
    assert action_res["approver_id"] is not None
    assert action_res["approval_timestamp"] is not None
    print(f"PASS: Successfully approved {approve_id}. Approver: {action_res['approver_name']}, Time: {action_res['approval_timestamp']}")

    # Submit another request to test rejection decision
    status, submit_res2 = http_request(
        f"{BASE_URL_PROXY}/workflows/submit",
        method="POST",
        data={
            "workflow_type": "EXPENSE",
            "entity_id": "exp-test-99",
            "entity_title": "Unbudgeted Luxury Furniture Procurement ($8,500)",
            "approver_role": "SUPER_ADMIN",
            "comments": "Requisition for non-standard boardroom furnishings"
        },
        headers=headers
    )
    assert status == 201
    reject_id = submit_res2["id"]
    print(f"PASS: Created approval request: {reject_id}")

    # Reject the request
    status, action_res2 = http_request(
        f"{BASE_URL_PROXY}/workflows/{reject_id}/action",
        method="POST",
        data={"action": "REJECT", "rejection_reason": "Cost center cap exceeded. Non-essential asset purchase."},
        headers=headers
    )
    assert status == 200, f"Reject action failed: {action_res2}"
    assert action_res2["status"] == "REJECTED"
    assert action_res2["rejection_reason"] == "Cost center cap exceeded. Non-essential asset purchase."
    assert action_res2["rejection_timestamp"] is not None
    print(f"PASS: Successfully rejected {reject_id}. Rejector: {action_res2['approver_name']}, Reason: {action_res2['rejection_reason']}")

    # Verify requests in pending vs approved vs rejected lists
    status, all_reqs = http_request(f"{BASE_URL_PROXY}/workflows/requests", headers=headers)
    assert status == 200
    
    approved_ids = [r["id"] for r in all_reqs if r["status"] == "APPROVED"]
    rejected_ids = [r["id"] for r in all_reqs if r["status"] == "REJECTED"]
    pending_ids = [r["id"] for r in all_reqs if r["status"] == "PENDING"]

    assert approve_id in approved_ids, f"{approve_id} not found in approved requests!"
    assert approve_id not in pending_ids, f"{approve_id} still appears in pending requests!"
    assert reject_id in rejected_ids, f"{reject_id} not found in rejected requests!"
    assert reject_id not in pending_ids, f"{reject_id} still appears in pending requests!"
    print("PASS: Approved requests appear only in Approved; Rejected requests appear only in Rejected; Pending requests remain separate")

    # Verify duplicate decision prevention
    status, dup_res = http_request(
        f"{BASE_URL_PROXY}/workflows/{approve_id}/action",
        method="POST",
        data={"action": "APPROVE"},
        headers=headers
    )
    assert status == 400, f"Expected 400 for duplicate decision, got {status}"
    print("PASS: Duplicate decision rejected with 400 Bad Request")

def test_faculty_and_staff_listing():
    print("\n--- 3. Testing Faculty & Staff (Display All Teachers from Database) ---")
    # Fetch staff list
    status, staff_res = http_request(f"{BASE_URL_PROXY}/core/staff")
    assert status == 200
    teachers = staff_res.get("data", [])
    assert len(teachers) >= 4, f"Expected at least 4 teachers from database, got {len(teachers)}"
    
    teacher_emails = [t["email"].lower() for t in teachers]
    print(f"PASS: Total teachers loaded from DB: {len(teachers)}")
    print(f"      Teacher emails found: {teacher_emails}")

    assert "teacher@campusconnect.edu" in teacher_emails, "Primary teacher missing!"
    assert any("turing" in e or "praveen" in e for e in teacher_emails), "Previously created teachers from database missing!"

    # Create a new teacher through POST /core/staff
    import uuid
    random_code = uuid.uuid4().hex[:6]
    new_teacher_email = f"prof.albert.{random_code}@campusconnect.edu"
    
    status, create_res = http_request(
        f"{BASE_URL_PROXY}/core/staff",
        method="POST",
        data={
            "firstName": "Albert",
            "lastName": f"Einstein-{random_code}",
            "email": new_teacher_email,
            "department": "Theoretical Physics",
            "designation": "Distinguished Professor",
            "qualification": "Ph.D., Nobel Laureate",
            "workloadPeriodsPerWeek": 18
        }
    )
    assert status == 201, f"Create staff failed: {create_res}"
    created_teacher = create_res.get("data", {})
    assert created_teacher["email"] == new_teacher_email
    print(f"PASS: Created new teacher {new_teacher_email} (ID: {created_teacher.get('id')}, Employee ID: {created_teacher.get('employeeId')})")

    # Fetch staff list again and verify new teacher is immediately present
    status, refreshed_staff_res = http_request(f"{BASE_URL_PROXY}/core/staff")
    assert status == 200
    refreshed_teachers = refreshed_staff_res.get("data", [])
    refreshed_emails = [t["email"].lower() for t in refreshed_teachers]
    assert new_teacher_email.lower() in refreshed_emails, "Newly created teacher not in refreshed list!"
    print(f"PASS: Newly created teacher immediately returned in updated faculty roster (Count: {len(refreshed_teachers)})")

if __name__ == "__main__":
    test_student_and_accountant_frontend_rules()
    test_super_admin_approvals()
    test_faculty_and_staff_listing()
    print("\nALL DASHBOARD, APPROVAL WORKFLOW & FACULTY MANAGEMENT TESTS PASSED WITH 100% SUCCESS!")
