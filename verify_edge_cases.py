import sys
import json
import urllib.request
import urllib.error

BASE_URL = "http://127.0.0.1:8000/api/v1"

def make_req(path, method="GET", data=None, headers=None):
    url = f"{BASE_URL}{path}"
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)
    
    payload = None
    if data is not None:
        if isinstance(data, str):
            payload = data.encode("utf-8")
        else:
            payload = json.dumps(data).encode("utf-8")
            
    req = urllib.request.Request(url, data=payload, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            resp_body = resp.read().decode("utf-8")
            parsed = json.loads(resp_body) if resp_body else {}
            return resp.status, parsed
    except urllib.error.HTTPError as err:
        err_body = err.read().decode("utf-8")
        try:
            parsed = json.loads(err_body)
        except Exception:
            parsed = {"detail": err_body}
        return err.code, parsed

def login(email, password):
    status, data = make_req("/auth/login", method="POST", data={"email": email, "password": password})
    if status != 200 or not (data.get("access_token") or data.get("token")):
        raise RuntimeError(f"Login failed for {email}: {status} - {data}")
    token = data.get("access_token") or data.get("token")
    return {"Authorization": f"Bearer {token}", "X-Campus-Id": "c-downtown-01"}

def main():
    print("=== RUNNING SUPPLEMENTARY ACCOUNTANT EDGE-CASE TESTS ===")
    acc_headers = login("accountant@campusconnect.edu", "Finance123!")
    adm_headers = login("admin@campusconnect.edu", "Admin123!")

    # Edge Case 1: Standard low-value invoice (< $1000, requires_approval=False)
    low_payload = {
        "studentId": "usr-student-06",
        "title": "Library Lost Book Fine",
        "amount": 45.0,
        "requires_approval": False,
        "items": [
            {"title": "Library Lost Book Replacement", "amount": 45.0, "fee_category": "LIBRARY"}
        ]
    }
    status, low_inv = make_req("/core/finance/invoices", method="POST", data=low_payload, headers=acc_headers)
    assert status == 201
    assert low_inv["data"]["approval_status"] == "APPROVED", "Low value invoice should be directly APPROVED"
    print("✓ [PASS] Edge Case 1: Low-value invoice (< $1,000) automatically APPROVED without secondary routing.")

    # Edge Case 2: Accountant blocked from creating staff accounts (Part 3)
    status, staff_resp = make_req("/core/staff", method="POST", data={
        "firstName": "Unauthorized",
        "lastName": "Teacher",
        "email": "unauth@campusconnect.edu",
        "role": "TEACHER"
    }, headers=acc_headers)
    assert status == 403, f"Accountant should be forbidden from creating staff: {status} - {staff_resp}"
    print("✓ [PASS] Edge Case 2: Accountant strictly forbidden (403) from creating staff accounts.")

    # Edge Case 3: Rejection synchronization
    rej_payload = {
        "studentId": "usr-student-06",
        "title": "Unverified Fee Concession Invoice",
        "amount": 2500.0,
        "requires_approval": True,
        "items": [{"title": "Unverified Tuition", "amount": 2500.0, "fee_category": "TUITION"}]
    }
    status, rej_inv = make_req("/core/finance/invoices", method="POST", data=rej_payload, headers=acc_headers)
    assert status == 201
    rej_inv_id = rej_inv["data"]["id"]

    # Find the approval request as admin
    status, reqs = make_req("/workflows/requests", headers=adm_headers)
    appr_target = next((r for r in reqs if r["workflow_type"] == "INVOICE" and r["entity_id"] == rej_inv_id), None)
    assert appr_target is not None

    # Admin rejects it
    status, rej_act = make_req(f"/workflows/{appr_target['id']}/action", method="POST", data={
        "action": "REJECT",
        "rejection_reason": "Documentation incomplete"
    }, headers=adm_headers)
    assert status == 200

    # Verify invoice status is REJECTED
    status, chk_rej = make_req(f"/core/finance/invoices/{rej_inv_id}", headers=acc_headers)
    assert chk_rej["data"]["approval_status"] == "REJECTED"
    print("✓ [PASS] Edge Case 3: Rejection decision correctly synchronized to invoice record.")

    print("ALL SUPPLEMENTARY EDGE-CASE TESTS PASSED!")

if __name__ == "__main__":
    main()
