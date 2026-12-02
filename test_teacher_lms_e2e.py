import urllib.request
import urllib.parse
import json
import time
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
        return e.code, json.loads(content) if content else {}
    except Exception as e:
        print(f"Request failed: {e}")
        raise

def test_full_workflow():
    print("=== STARTING COMPREHENSIVE E2E VERIFICATION ===")

    # 1. Login as Teacher
    print("\n--- Step 1: Teacher Login ---")
    status, teacher_data = request(
        "POST",
        "/api/v1/auth/login",
        {"email": "teacher@campusconnect.edu", "password": "Teacher123!"}
    )
    assert status == 200, f"Teacher login failed: {teacher_data}"
    token = teacher_data["access_token"]
    user_obj = teacher_data["user"]
    user_roles = user_obj.get("roles", [user_obj.get("role")])
    print(f"Teacher logged in successfully. User: {user_obj.get('full_name')}, Roles: {user_roles}")
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Teacher creates new Student account
    ts = int(time.time())
    new_student_email = f"student.test.{ts}@campusconnect.edu"
    new_admission_no = f"ADM-2026-{ts%10000:04d}"
    print(f"\n--- Step 2: Teacher provisions Student ({new_student_email}, {new_admission_no}) ---")
    
    student_payload = {
        "full_name": f"Priya Test Student {ts%1000}",
        "email": new_student_email,
        "phone": "+91 98765 43210",
        "admission_number": new_admission_no,
        "class_name": "Grade 10",
        "section": "A",
        "academic_year": "2026-2027",
        "date_of_birth": "2010-05-14",
        "password": "SecureStudentPass123!"
    }
    
    status, created_student = request("POST", "/api/v1/users/create-student", student_payload, headers)
    assert status in (200, 201), f"Create student failed (status {status}): {created_student}"
    print(f"Student created successfully: {created_student['student']['full_name']}")
    print(f"Temporary Password: {created_student['temp_password']}")
    print(f"Admission Number: {created_student['admission_number']}")
    created_roles = created_student["student"].get("roles", [created_student["student"].get("role")])
    assert "STUDENT" in created_roles, f"Role STUDENT not found in {created_roles}"

    # 3. Test Student Immediate Login
    print(f"\n--- Step 3: Newly created Student logs in directly via /auth/login ---")
    status, stu_data = request(
        "POST",
        "/api/v1/auth/login",
        {"email": new_student_email, "password": "SecureStudentPass123!"}
    )
    assert status == 200, f"Student login failed: {stu_data}"
    stu_user = stu_data["user"]
    stu_roles = stu_user.get("roles", [stu_user.get("role")])
    print(f"Student login successful! Logged in as: {stu_user['email']}")
    print(f"Roles: {stu_roles}, Must Change Password: {stu_user.get('must_change_password')}")
    assert "STUDENT" in stu_roles
    assert stu_user.get("must_change_password") is True

    # 4. Teacher fetches Submissions
    print("\n--- Step 4: Teacher fetches submissions and tests LMS Review & Grade ---")
    status, subs_resp = request("GET", "/api/v1/core/assignments/submissions", None, headers)
    assert status == 200, f"Fetch submissions failed: {subs_resp}"
    submissions = subs_resp.get("data", subs_resp) if isinstance(subs_resp, dict) else subs_resp
    print(f"Total submissions fetched: {len(submissions)}")
    assert len(submissions) > 0, "No submissions found!"
    
    target_sub = submissions[0]
    sub_id = target_sub["id"]
    print(f"Grading submission {sub_id} for student {target_sub['student_name']} on assignment '{target_sub['assignment_title']}'...")
    
    max_m = target_sub.get("max_marks", 50.0)
    award_m = max_m * 0.96  # 96%
    print(f"Target sub max marks: {max_m}. Awarding {award_m} marks...")
    
    # Grade with 96% of max marks
    grade_payload = {
        "marks_awarded": float(award_m),
        "feedback": "Flawless mathematical proof and well-documented steps!",
        "grade": "A+",
        "status": "GRADED"
    }
    status, grade_resp = request(
        "POST",
        f"/api/v1/core/assignments/submissions/{sub_id}/grade",
        grade_payload,
        headers
    )
    assert status == 200, f"Grading failed: {grade_resp}"
    graded_sub = grade_resp.get("data", grade_resp) if isinstance(grade_resp, dict) else grade_resp
    print(f"Grading saved! Status: {graded_sub['status']}, Marks: {graded_sub['marks_awarded']}/{graded_sub['max_marks']}, Grade: {graded_sub['grade']}")
    assert graded_sub["marks_awarded"] == float(award_m)
    assert graded_sub["grade"] == "A+"
    assert graded_sub["status"] == "GRADED"
    assert graded_sub["feedback"] == "Flawless mathematical proof and well-documented steps!"

    # 5. Verify Teacher Dashboard reflects the graded submission
    print("\n--- Step 5: Verify Teacher Dashboard updates ---")
    status, dash_data = request("GET", "/api/v1/dashboard/teacher", None, headers)
    assert status == 200
    updated_subs = dash_data.get("recent_submissions", [])
    matching = [s for s in updated_subs if s["id"] == sub_id]
    assert len(matching) > 0, "Graded submission not found in teacher dashboard!"
    print(f"Teacher dashboard confirmed submission {sub_id} status: {matching[0]['status']}, marks: {matching[0]['marks_awarded']}")
    assert matching[0]["status"] == "GRADED"

    # 6. Verify Student can view their own submissions / Teacher can view student submissions
    print("\n--- Step 6: Verify Student submissions view ---")
    stu_token = stu_data["access_token"]
    stu_headers = {"Authorization": f"Bearer {stu_token}"}
    
    # 6a. Student checks their own submissions endpoint
    new_student_id = created_student["student"]["id"]
    status, stu_own_resp = request("GET", f"/api/v1/core/students/{new_student_id}/submissions", None, stu_headers)
    assert status == 200, f"Failed to get student's own submissions: {stu_own_resp}"
    print(f"Newly created student successfully accessed their own submissions endpoint (Status: {status})")

    # 6b. Teacher checks Aryan's graded submissions
    status, aryan_resp = request("GET", "/api/v1/core/students/stu-aryan-01/submissions", None, headers)
    assert status == 200, f"Failed teacher fetch aryan submissions: {aryan_resp}"
    aryan_subs = aryan_resp.get("data", aryan_resp) if isinstance(aryan_resp, dict) else aryan_resp
    print(f"Student Aryan has {len(aryan_subs)} submissions recorded.")
    graded_aryan = [s for s in aryan_subs if s["id"] == sub_id]
    if graded_aryan:
        print(f"Graded submission verified: grade='{graded_aryan[0]['grade']}', marks={graded_aryan[0]['marks_awarded']}, feedback='{graded_aryan[0]['feedback']}'")
        assert graded_aryan[0]["grade"] == "A+"
        assert graded_aryan[0]["marks_awarded"] == 48.0

    # 7. Security & RBAC Checks
    print("\n--- Step 7: Security & RBAC Checks ---")
    # A student should NOT be allowed to grade submissions
    status, unauth_grade = request(
        "POST",
        f"/api/v1/core/assignments/submissions/{sub_id}/grade",
        grade_payload,
        stu_headers
    )
    print(f"Student attempt to grade submission status: {status} (Expected 403)")
    assert status == 403, "Student was able to grade submission!"

    # A teacher should NOT be able to provision ADMIN or SUPER_ADMIN
    invalid_role_payload = {
        "email": f"hacker.{ts}@test.com",
        "full_name": "Hacker Admin",
        "role_names": ["SUPER_ADMIN"],
        "password": "Password123!"
    }
    status, unauth_create = request(
        "POST",
        "/api/v1/users",
        invalid_role_payload,
        headers
    )
    print(f"Teacher attempt to create SUPER_ADMIN via /users status: {status} (Expected 403)")
    assert status == 403, f"Teacher was able to provision admin/super_admin! Response: {unauth_create}"

    # Duplicate admission number should be rejected
    status, dup_res = request("POST", "/api/v1/users/create-student", student_payload, headers)
    print(f"Duplicate student creation status: {status} (Expected 400)")
    assert status == 400, "Duplicate admission number / email was not rejected!"

    print("\n=== ALL E2E VERIFICATION TESTS PASSED SUCCESSFULLY! ===")

if __name__ == "__main__":
    test_full_workflow()
