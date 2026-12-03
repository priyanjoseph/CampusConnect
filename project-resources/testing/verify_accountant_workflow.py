import sys
import json
import urllib.request
import urllib.error
import urllib.parse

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
    print("=" * 80)
    print("CAMPUSCONNECT ERP — ACCOUNTANT FINANCIAL WORKFLOW VERIFICATION SUITE")
    print("=" * 80)

    # 1. Login as Accountant and Admin
    acc_headers = login("accountant@campusconnect.edu", "Finance123!")
    print("✓ [PASS] 1. Authenticated as Accountant (accountant@campusconnect.edu).")

    adm_headers = login("admin@campusconnect.edu", "Admin123!")
    print("✓ [PASS] 2. Authenticated as School Admin (admin@campusconnect.edu).")

    # 3. Fetch Students
    status, stu_data = make_req("/core/students", headers=acc_headers)
    assert status == 200, f"Failed to fetch students: {status} - {stu_data}"
    students = stu_data.get("data", [])
    assert len(students) > 0, "No students returned!"
    target_stu = students[0]
    stu_id = target_stu["id"]
    stu_name = target_stu.get("fullName") or target_stu.get("firstName") or "Aryan Sharma"
    print(f"✓ [PASS] 3. Student list loaded successfully. Target student: {stu_name} (ID: {stu_id})")

    # 4. Generate High-Value Invoice with Line Items ($1,550)
    inv_payload = {
        "studentId": stu_id,
        "title": "Grade 10 Term 1 Comprehensive Fee",
        "amount": 1550.0,
        "dueDate": "2026-12-20",
        "invoiceDate": "2026-11-30",
        "requires_approval": True,
        "items": [
            {"title": "Tuition Fee - Advanced Secondary", "amount": 1200.0, "fee_category": "TUITION"},
            {"title": "Science & Computer Laboratory Fee", "amount": 350.0, "fee_category": "LAB"}
        ],
        "notes": "Includes academic tuition and term 1 advanced laboratory consumables."
    }
    status, inv_resp = make_req("/core/finance/invoices", method="POST", data=inv_payload, headers=acc_headers)
    assert status == 201, f"Failed to create invoice: {status} - {inv_resp}"
    inv_data = inv_resp.get("data", {})
    inv_id = inv_data["id"]
    inv_num = inv_data["invoice_number"]
    assert inv_data["total"] == 1550.0, f"Expected 1550.0 total, got {inv_data['total']}"
    assert inv_data["approval_status"] == "PENDING", f"Expected PENDING approval status, got {inv_data['approval_status']}"
    assert len(inv_data.get("items", [])) == 2, f"Expected 2 line items, got {len(inv_data.get('items', []))}"
    print(f"✓ [PASS] 4. High-value invoice {inv_num} generated with PENDING approval status.")

    # 5. Fetch Full Invoice Details by ID
    status, detail_data = make_req(f"/core/finance/invoices/{inv_id}", headers=acc_headers)
    assert status == 200, f"Failed to get invoice detail: {status} - {detail_data}"
    inv_detail = detail_data.get("data", {})
    assert inv_detail["id"] == inv_id
    assert len(inv_detail["items"]) == 2
    print(f"✓ [PASS] 5. Invoice details endpoint retrieved full line items: {[it['title'] for it in inv_detail['items']]}")

    # 6. Verify Accountant Approvals Role Scoping (PART 2)
    status, appr_queue = make_req("/workflows/requests", headers=acc_headers)
    assert status == 200, f"Failed to get approvals: {status} - {appr_queue}"
    
    # Assert NO leave or admission workflows appear
    for req in appr_queue:
        assert req["workflow_type"] not in ["LEAVE", "ADMISSION", "ATTENDANCE"], \
            f"Violation: Non-financial workflow {req['workflow_type']} exposed to Accountant!"
    
    # Assert invoice approval request appears in financial queue
    invoice_appr = next((r for r in appr_queue if r["workflow_type"] == "INVOICE" and r["entity_id"] == inv_id), None)
    assert invoice_appr is not None, f"Generated invoice {inv_id} approval request not found in approval queue!"
    print(f"✓ [PASS] 6. Accountant approvals view scoped to financial items only. Pending approval request: {invoice_appr['id']}")

    # 7. Separation of Duties Check
    status, act_resp = make_req(f"/workflows/{invoice_appr['id']}/action", method="POST", data={
        "action": "APPROVE",
        "comments": "Self-approval test"
    }, headers=acc_headers)
    assert status == 403, f"Expected 403 Forbidden for self-approval, got {status}: {act_resp}"
    print("✓ [PASS] 7. Separation of duties strictly enforced (Accountant blocked from self-approving invoice).")

    # 8. Admin Approval of Invoice
    status, adm_act_resp = make_req(f"/workflows/{invoice_appr['id']}/action", method="POST", data={
        "action": "APPROVE",
        "comments": "Audited and ratified by School Administration."
    }, headers=adm_headers)
    assert status == 200, f"Admin approval failed: {status} - {adm_act_resp}"
    print(f"✓ [PASS] 8. School Admin successfully ratified invoice approval {invoice_appr['id']}.")

    # 9. Verify Invoice Status Updated to APPROVED
    status, inv_check = make_req(f"/core/finance/invoices/{inv_id}", headers=acc_headers)
    assert status == 200
    assert inv_check["data"]["approval_status"] == "APPROVED", \
        f"Expected approval_status APPROVED, got {inv_check['data']['approval_status']}"
    print("✓ [PASS] 9. Invoice approval_status synchronized to APPROVED in core ledger.")

    # 10. Process Payment on Approved Invoice
    pay_payload = {
        "invoice_id": inv_id,
        "amount": 1550.0,
        "payment_method": "ONLINE_CARD",
        "transaction_reference": f"TXN-TEST-{inv_id}"
    }
    status, pay_resp = make_req("/core/finance/payments", method="POST", data=pay_payload, headers=acc_headers)
    assert status == 200, f"Payment failed: {status} - {pay_resp}"
    print(f"✓ [PASS] 10. Payment processed on approved invoice. Receipt: {pay_resp.get('data', {}).get('receipt_number')}")

    # 11. Verify Financial Reconciliation & Reporting
    status, rec_resp = make_req("/core/finance/reconcile", headers=acc_headers)
    assert status == 200
    rec_data = rec_resp.get("data", {})
    print(f"✓ [PASS] 11. Financial Reconciliation verified: Total Invoiced=${rec_data.get('total_invoices')}, Collected=${rec_data.get('total_collected')}")

    # 12. Verify HR Payroll Endpoints
    status, slips_resp = make_req("/core/hr/salary-slips", headers=acc_headers)
    assert status == 200
    slips = slips_resp.get("data", [])
    print(f"✓ [PASS] 12. HR Payroll Salary Slips endpoint verified ({len(slips)} slips returned).")

    print("=" * 80)
    print("ALL 12 AUTOMATED TESTS PASSED SUCCESSFULLY!")
    print("=" * 80)

if __name__ == "__main__":
    main()
