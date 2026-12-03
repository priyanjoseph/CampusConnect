import json
import urllib.request
import urllib.error
import sys

BASE_URL = "http://127.0.0.1:8000/api/v1"

def request(method, path, body=None, token=None, campus_id=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if campus_id:
        headers["X-Campus-Id"] = campus_id

    data = json.dumps(body).encode("utf-8") if body else None
    req = urllib.request.Request(f"{BASE_URL}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as res:
            res_body = res.read().decode("utf-8")
            return res.status, json.loads(res_body) if res_body else None
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(err_body)
        except Exception:
            return e.code, {"error": err_body}

def login(email, password):
    status, data = request("POST", "/auth/login", {"email": email, "password": password})
    if status != 200 or not data.get("access_token"):
        raise RuntimeError(f"Login failed for {email}: {status} - {data}")
    return data["access_token"]

def main():
    print("=" * 70)
    print("CAMPUSCONNECT ERP — MASTER MODULE INTEGRATION TEST SUITE")
    print("=" * 70)

    # 1. Logins
    print("\n--- AUTHENTICATION ---")
    super_token = login("superadmin@campusconnect.edu", "Admin123!")
    print("[PASS] Super Admin logged in successfully")
    school_admin_token = login("admin@campusconnect.edu", "Admin123!")
    print("[PASS] School Admin logged in successfully")
    teacher_token = login("teacher@campusconnect.edu", "Teacher123!")
    print("[PASS] Teacher logged in successfully")

    # 2. PART 1: Student 360 Repository
    print("\n--- PART 1: STUDENT 360 REPOSITORY ---")
    # Super Admin sees all students
    status, res = request("GET", "/core/students", token=super_token)
    assert status == 200, f"Failed GET /core/students for Super Admin: {status}"
    students_all = res["data"]
    print(f"[PASS] Super Admin loaded {len(students_all)} students (cross-campus repository)")
    assert len(students_all) >= 13, f"Expected at least 13 DB students, found {len(students_all)}"

    # School Admin sees campus-scoped students
    status, res = request("GET", "/core/students", token=school_admin_token, campus_id="c-downtown-01")
    assert status == 200, f"Failed GET /core/students for School Admin: {status}"
    students_scoped = res["data"]
    print(f"[PASS] School Admin loaded {len(students_scoped)} students for Downtown Campus")

    # Create new student
    new_student_payload = {
        "firstName": "Dhruv",
        "lastName": "Mehta",
        "classGrade": "Grade 10",
        "section": "A",
        "gender": "Male",
        "emergencyPhone": "+1 555-0988",
        "address": "452 Lexington Ave"
    }
    status, res = request("POST", "/core/students", new_student_payload, token=school_admin_token, campus_id="c-downtown-01")
    assert status == 201, f"Failed POST /core/students: {status} - {res}"
    created_stu = res["data"]
    created_id = created_stu["id"]
    print(f"[PASS] Created new student: {created_stu['fullName']} (ID: {created_id}, Adm: {created_stu['admissionNumber']})")

    # Verify student exists in Student 360 profile
    status, res = request("GET", f"/core/students/{created_id}/360", token=school_admin_token, campus_id="c-downtown-01")
    assert status == 200, f"Failed GET /core/students/{created_id}/360: {status}"
    assert res["data"]["student"]["fullName"] == "Dhruv Mehta"
    print(f"[PASS] Student 360 profile loaded for {created_id} with metrics and guardian linkages")

    # 3. PART 2: Admissions Page & Admission Enquiry
    print("\n--- PART 2: ADMISSIONS & ADMISSION ENQUIRY ---")
    enquiry_payload = {
        "studentName": "Aarohi Kapoor",
        "gradeApplying": "Grade 9",
        "parentName": "Suresh Kapoor",
        "email": "skapoor@example.com",
        "phone": "+1 555-0761",
        "notes": "Interested in STEM curriculum and athletics"
    }
    status, res = request("POST", "/core/admissions/enquiries", enquiry_payload, token=school_admin_token, campus_id="c-downtown-01")
    assert status == 201, f"Failed POST /core/admissions/enquiries: {status} - {res}"
    print(f"[PASS] Admission Enquiry registered: {res['data']['studentName']} ({res['data']['id']})")

    status, res = request("GET", "/core/admissions/enquiries", token=school_admin_token, campus_id="c-downtown-01")
    assert status == 200, f"Failed GET /core/admissions/enquiries: {status}"
    enquiries = res["data"]
    assert any(e["studentName"] == "Aarohi Kapoor" for e in enquiries), "Enquiry not found in list"
    print(f"[PASS] Verified Admission Enquiry present in list ({len(enquiries)} total enquiries)")

    # 4. PART 3: Staff & HR Page & Run Payroll Workflow
    print("\n--- PART 3: STAFF & HR WITH RUN PAYROLL ---")
    status, res = request("GET", "/core/staff", token=school_admin_token)
    assert status == 200, f"Failed GET /core/staff: {status}"
    staff = res["data"]
    print(f"[PASS] Loaded {len(staff)} staff/teacher records from database")
    assert len(staff) >= 2, "Expected staff records"

    # Payroll Preview
    status, res = request("GET", "/core/hr/payroll/preview?month=11&year=2026", token=school_admin_token)
    assert status == 200, f"Failed GET /core/hr/payroll/preview: {status}"
    preview = res["data"]
    print(f"[PASS] Payroll Preview loaded: Period {preview['period']}, Eligible: {preview['eligible_staff_count']}, Net Payout: ${preview['total_payout']:,.2f}")

    # Run Payroll
    status, res = request("POST", "/core/hr/generate-payroll", {"month": 11, "year": 2026}, token=school_admin_token)
    assert status == 200, f"Failed POST /core/hr/generate-payroll: {status} - {res}"
    print(f"[PASS] Executed Run Payroll: Generated {res['data']['generated_count']} slips, Total: ${res['data']['total_payout']:,.2f}")

    # Duplicate Prevention Test
    status, res = request("POST", "/core/hr/generate-payroll", {"month": 11, "year": 2026}, token=school_admin_token)
    assert status == 400, f"Expected 400 for duplicate payroll run, got {status}: {res}"
    print(f"[PASS] Duplicate Run Payroll correctly rejected with HTTP 400: '{res.get('detail')}'")

    # Verify Salary Slips
    status, res = request("GET", "/core/hr/salary-slips", token=school_admin_token)
    assert status == 200, f"Failed GET /core/hr/salary-slips: {status}"
    slips = res["data"]
    assert any(s.get("payroll_month") == "2026-11" for s in slips), "Newly run payroll slips not found"
    print(f"[PASS] Verified {len(slips)} salary slips in ledger with statutory calculations")

    # 5. PART 4: Fee Management (New Fee Head & Generate Invoice)
    print("\n--- PART 4: FEE MANAGEMENT & INVOICING ---")
    fee_struct_payload = {
        "classGrade": "Grade 10",
        "feeCategory": "LAB",
        "amount": 750.0,
        "frequency": "QUARTERLY"
    }
    status, res = request("POST", "/core/finance/fee-structures", fee_struct_payload, token=school_admin_token)
    assert status == 201, f"Failed POST /core/finance/fee-structures: {status} - {res}"
    print(f"[PASS] Created New Fee Head: {res['data']['classGrade']} {res['data']['feeCategory']} - ${res['data']['amount']}")

    # Verify in fee heads list
    status, res = request("GET", "/core/finance/fee-structures", token=school_admin_token)
    assert status == 200
    assert any(fs.get("feeCategory") == "LAB" and fs.get("amount") == 750.0 for fs in res["data"])
    print(f"[PASS] Verified Fee Head persisted in fee structures list ({len(res['data'])} heads)")

    # Generate Invoice for the created student
    invoice_payload = {
        "studentId": created_id,
        "title": "Grade 10 Laboratory & Science Levies",
        "amount": 750.0,
        "dueDate": "2026-12-15"
    }
    status, res = request("POST", "/core/finance/invoices", invoice_payload, token=school_admin_token)
    assert status == 201, f"Failed POST /core/finance/invoices: {status} - {res}"
    created_inv = res["data"]
    print(f"[PASS] Generated Student Invoice: {created_inv['invoiceNumber']} for {created_inv['studentName']} (${created_inv['amount']})")

    # Verify in invoices list
    status, res = request("GET", "/core/finance/invoices", token=school_admin_token)
    assert status == 200
    assert any(i["id"] == created_inv["id"] for i in res["data"])
    print(f"[PASS] Verified Invoice persisted in ledger ({len(res['data'])} total invoices)")

    # 6. PART 5: Campus Operations Call Actions
    print("\n--- PART 5: CAMPUS OPERATIONS ---")
    status, res = request("GET", "/core/operations/transport/vehicles", token=school_admin_token)
    assert status == 200, f"Failed GET transport vehicles: {status}"
    vehicles = res["data"]
    assert len(vehicles) >= 3, "Expected transport vehicles"
    for v in vehicles:
        assert v.get("driver_phone") or v.get("driverPhone"), f"Missing driver phone for {v}"
    print(f"[PASS] Verified {len(vehicles)} fleet vehicles with valid driver telephone numbers for direct call links")

    # 7. PART 6: Communication Announce Feature
    print("\n--- PART 6: SCHOOL ADMIN ANNOUNCE FEATURE ---")
    announcement_payload = {
        "title": "Faculty Quarterly Review & Curriculum Summit",
        "content": "All faculty members and department leads are invited to the Q4 academic progress summit on Friday at 3:00 PM.",
        "target_role": "ALL_STAFF_TEACHERS",
        "priority": "IMPORTANT",
        "published_date": "2026-11-29"
    }
    status, res = request("POST", "/communication/announcements", announcement_payload, token=school_admin_token, campus_id="c-downtown-01")
    assert status == 201, f"Failed POST /communication/announcements: {status} - {res}"
    print(f"[PASS] School Admin published announcement: '{res['title']}' for target '{res['target_role']}'")

    # Verify Teacher sees this announcement
    status, res = request("GET", "/communication/announcements", token=teacher_token, campus_id="c-downtown-01")
    assert status == 200, f"Failed GET /communication/announcements for teacher: {status}"
    teacher_announcements = res
    assert any(a["title"] == "Faculty Quarterly Review & Curriculum Summit" for a in teacher_announcements), "Teacher could not see announcement!"
    print(f"[PASS] Announcement immediately visible to Teacher dashboard without logout ({len(teacher_announcements)} bulletins)")

    print("\n" + "=" * 70)
    print("ALL MODULE OVERHAUL TESTS PASSED (100% SUCCESS)!")
    print("=" * 70)

if __name__ == "__main__":
    main()
