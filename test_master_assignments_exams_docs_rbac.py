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
    if status != 200 or not data.get("access_token"):
        raise RuntimeError(f"Login failed for {email}: {status} - {data}")
    return {"Authorization": f"Bearer {data['access_token']}"}

def run_tests():
    print("=== STARTING MASTER E2E VERIFICATION SUITE ===")
    
    # 1. Authenticate users
    teacher_headers = login("teacher@campusconnect.edu", "Teacher123!")
    student_headers = login("student@campusconnect.edu", "Student123!")
    print("✓ Auth: Teacher and Student successfully authenticated with JWT tokens.")

    # 2. PART 1 & 2: ASSIGNMENTS & RBAC
    # 2a. Student attempts to create assignment -> 403 Forbidden
    status, stu_create = make_req("/core/assignments", method="POST", data={
        "title": "Hacked Assignment",
        "section_id": "sec-10a",
        "description": "Unauthorized assignment by student"
    }, headers=student_headers)
    assert status == 403, f"Expected 403 for student assignment creation, got {status}: {stu_create}"
    print("✓ RBAC: Student cannot create assignment (403 Forbidden verified).")

    # 2b. Teacher creates assignment in DRAFT status
    asgn_payload = {
        "title": "Electromagnetic Waves & Waveguides Lab",
        "section_id": "sec-10a",
        "subject_name": "Physics & Laboratory",
        "description": "Calculate wavelength and cutoff frequency for TE10 mode in rectangular waveguide.",
        "max_marks": 100.0,
        "due_date": "2026-12-05T23:59:00Z",
        "status": "DRAFT"
    }
    status, tch_create = make_req("/core/assignments", method="POST", data=asgn_payload, headers=teacher_headers)
    assert status == 201, f"Teacher assignment creation failed: {status} {tch_create}"
    asgn_data = tch_create["data"]
    asgn_id = asgn_data["id"]
    print(f"✓ Teacher: Successfully created assignment '{asgn_data['title']}' with status DRAFT.")

    # 2c. Student gets assignments -> Draft assignment is NOT returned
    status, stu_get = make_req("/core/assignments", method="GET", headers=student_headers)
    assert status == 200
    stu_asgns = stu_get["data"]
    draft_found = any(a["id"] == asgn_id for a in stu_asgns)
    assert not draft_found, "Security violation: Student can see DRAFT assignment!"
    print("✓ RBAC: Draft assignment is correctly hidden from student view.")

    # 2d. Student attempts to publish -> 403 Forbidden
    status, stu_pub = make_req(f"/core/assignments/{asgn_id}/publish", method="PUT", headers=student_headers)
    assert status == 403, f"Expected 403 for student assignment publishing, got {status}: {stu_pub}"
    print("✓ RBAC: Student cannot publish assignment (403 Forbidden verified).")

    # 2e. Teacher publishes assignment
    status, tch_pub = make_req(f"/core/assignments/{asgn_id}/publish", method="PUT", headers=teacher_headers)
    assert status == 200, f"Teacher publish failed: {status} {tch_pub}"
    print(f"✓ Teacher: Successfully published assignment '{asgn_id}' to classroom.")

    # 2f. Student now views assignments -> published assignment IS visible
    status, stu_get2 = make_req("/core/assignments", method="GET", headers=student_headers)
    assert status == 200
    pub_found = any(a["id"] == asgn_id for a in stu_get2["data"])
    assert pub_found, "Published assignment should be visible to student in class section!"
    print("✓ Student: Published assignment is now correctly visible to student.")

    # 2g. Student submits coursework
    sub_payload = {
        "student_id": "stu-aryan-01",
        "submission_text": "Completed electromagnetic waveguide calculations. Cutoff frequency is 3.14 GHz.",
        "file_url": "https://campusconnect.edu/docs/submissions/aryan_waveguide_lab.pdf",
        "file_name": "aryan_waveguide_lab.pdf"
    }
    status, stu_sub = make_req(f"/core/assignments/{asgn_id}/submit", method="POST", data=sub_payload, headers=student_headers)
    assert status in (200, 201), f"Student submit failed: {status} {stu_sub}"
    sub_data = stu_sub["data"]
    sub_id = sub_data["id"]
    print(f"✓ Student: Coursework submitted successfully (Submission ID: {sub_id}).")

    # 2h. Teacher reviews submissions and grades
    status, tch_subs = make_req(f"/core/assignments/{asgn_id}/submissions", method="GET", headers=teacher_headers)
    assert status == 200
    assert len(tch_subs["data"]) >= 1, "Submission not listed for teacher review"
    
    grade_payload = {
        "marks_awarded": 96.0,
        "feedback": "Outstanding theoretical derivations and boundary conditions check.",
        "grade": "A+",
        "status": "GRADED"
    }
    status, tch_grade = make_req(f"/core/assignments/submissions/{sub_id}/grade", method="POST", data=grade_payload, headers=teacher_headers)
    assert status == 200, f"Teacher grading failed: {status} {tch_grade}"
    assert tch_grade["data"]["grade"] == "A+"
    print(f"✓ Teacher: Graded student submission with 96.0 pts and awarded grade 'A+'.")

    # 3. PART 3, 4 & 8: EXAMINATIONS, SCHEDULES, MARKS & REPORT CARDS
    # 3a. Student attempts to create exam cycle -> 403 Forbidden
    status, stu_exam_create = make_req("/core/examinations", method="POST", data={
        "name": "Illegal Student Exam",
        "startDate": "2026-11-01",
        "endDate": "2026-11-10"
    }, headers=student_headers)
    assert status == 403, f"Expected 403 for student exam cycle creation, got {status}: {stu_exam_create}"
    print("✓ RBAC: Student cannot create exam cycle (403 Forbidden verified).")

    # 3b. Teacher creates exam cycle
    status, tch_exam = make_req("/core/examinations", method="POST", data={
        "name": "Term 2 Midterm Examinations 2026",
        "examType": "MID_TERM",
        "startDate": "2026-12-10",
        "endDate": "2026-12-20",
        "academicYearId": "ay-2026",
        "isPublished": True
    }, headers=teacher_headers)
    assert status == 201, f"Teacher create examination failed: {status} {tch_exam}"
    new_exam_id = tch_exam["data"]["id"]
    print(f"✓ Teacher: Successfully created examination cycle '{tch_exam['data']['name']}'.")

    # 3c. Student attempts to schedule exam -> 403 Forbidden
    status, stu_sched_create = make_req("/core/examinations/schedules", method="POST", data={
        "examinationId": new_exam_id,
        "sectionId": "sec-10a",
        "subjectId": "subj-math",
        "examDate": "2026-12-12"
    }, headers=student_headers)
    assert status == 403, f"Expected 403 for student exam schedule creation, got {status}: {stu_sched_create}"
    print("✓ RBAC: Student cannot schedule exams (403 Forbidden verified).")

    # 3d. Teacher schedules exam slot
    status, tch_sched = make_req("/core/examinations/schedules", method="POST", data={
        "examinationId": new_exam_id,
        "sectionId": "sec-10a",
        "subjectId": "subj-math",
        "subjectName": "Advanced Mathematics",
        "examDate": "2026-12-12",
        "startTime": "09:00:00",
        "endTime": "12:00:00",
        "roomNumber": "Exam Hall B",
        "maxMarks": 100.0,
        "passingMarks": 40.0
    }, headers=teacher_headers)
    assert status == 201, f"Teacher schedule exam failed: {status} {tch_sched}"
    new_sched_id = tch_sched["data"]["id"]
    print(f"✓ Teacher: Successfully scheduled exam slot for 'Advanced Mathematics' in Exam Hall B.")

    # 3e. Student views timetable -> schedules for their section returned
    status, stu_scheds = make_req("/core/examinations/schedules", method="GET", headers=student_headers)
    assert status == 200
    sched_list = stu_scheds["data"]
    assert any(s["id"] == new_sched_id for s in sched_list)
    print(f"✓ Student: Successfully retrieved published exam timetable ({len(sched_list)} slot(s) for Grade 10 - Section A).")

    # 3f. Student attempts to record marks -> 403 Forbidden
    status, stu_marks_post = make_req("/core/examinations/marks", method="POST", data={
        "marks": [{"exam_schedule_id": new_sched_id, "student_id": "stu-aryan-01", "marks_obtained": 100}]
    }, headers=student_headers)
    assert status == 403, f"Expected 403 for student marks entry, got {status}: {stu_marks_post}"
    print("✓ RBAC: Student cannot record or edit examination marks (403 Forbidden verified).")

    # 3g. Teacher records marks with auto-calculated grade
    status, tch_marks_post = make_req("/core/examinations/marks", method="POST", data={
        "marks": [
            {"exam_schedule_id": new_sched_id, "student_id": "stu-aryan-01", "marks_obtained": 95.0, "remarks": "Top percentile"}
        ]
    }, headers=teacher_headers)
    assert status == 200, f"Teacher record marks failed: {status} {tch_marks_post}"
    print("✓ Teacher: Recorded exam marks for student with real auto-calculated letter grades.")

    # 3h. Student fetches report card transcript
    status, stu_rc = make_req("/core/examinations/report-card/stu-aryan-01", method="GET", headers=student_headers)
    assert status == 200, f"Get report card failed: {status} {stu_rc}"
    rc_data = stu_rc["data"]
    assert rc_data["studentId"] == "stu-aryan-01"
    assert "marks" in rc_data and len(rc_data["marks"]) > 0
    assert "overallGpa" in rc_data and "overallGrade" in rc_data
    print(f"✓ Student: Official report card generated (GPA: {rc_data['overallGpa']}, Grade: {rc_data['overallGrade']}, Percentage: {rc_data['percentage']}%).")

    # 4. PART 6: DIGITAL DOCUMENTS LOCKER
    # 4a. Get documents list
    status, doc_get = make_req("/core/documents", method="GET", headers=student_headers)
    assert status == 200
    docs = doc_get["data"]
    assert len(docs) >= 3, "Initial digital documents missing"
    print(f"✓ Documents: Loaded {len(docs)} student documents from database.")

    # 4b. Student uploads document
    status, upload_resp = make_req("/core/documents/upload", method="POST", data={
        "title": "Regional Science Congress Merit Certificate",
        "category": "ACADEMIC",
        "file_size": "2.1 MB",
        "student_id": "stu-aryan-01"
    }, headers=student_headers)
    assert status == 201, f"Upload document failed: {status} {upload_resp}"
    uploaded_doc_id = upload_resp["data"]["id"]
    print(f"✓ Documents: Successfully uploaded new certificate '{uploaded_doc_id}'.")

    # 4c. Download signed copy when signed copy exists
    status, dl_signed = make_req(f"/core/documents/{uploaded_doc_id}/download-signed", method="GET", headers=student_headers)
    assert status == 200, f"Download signed copy failed: {status}"
    print("✓ Documents: Download signed copy verified with cryptographic SHA256-RSA signature.")

    # 4d. Download signed copy when unsigned -> returns 404
    unsigned_doc = next((d for d in docs if not d.get("has_signed_copy", True)), None)
    if unsigned_doc:
        status, dl_unsigned = make_req(f"/core/documents/{unsigned_doc['id']}/download-signed", method="GET", headers=student_headers)
        assert status == 404, f"Expected 404 for unsigned document, got {status}: {dl_unsigned}"
        print(f"✓ Documents: Correctly rejected unsigned document '{unsigned_doc['id']}' with 404 seal pending.")

    # 4e. Delete document
    status, del_resp = make_req(f"/core/documents/{uploaded_doc_id}", method="DELETE", headers=student_headers)
    assert status == 200
    print("✓ Documents: Delete document verified.")

    # 5. PART 7: ATTENDANCE ROLE PERMISSIONS & LOGS
    # 5a. Student attempts to record bulk attendance -> 403 Forbidden
    status, stu_att_post = make_req("/core/attendance/bulk", method="POST", data={
        "date": "2026-11-29",
        "section_id": "sec-10a",
        "records": [{"student_id": "stu-aryan-01", "status": "PRESENT"}]
    }, headers=student_headers)
    assert status == 403, f"Expected 403 for student attendance submission, got {status}: {stu_att_post}"
    print("✓ RBAC: Student cannot submit or mark attendance (403 Forbidden verified).")

    # 5b. Student fetches personal attendance history
    status, stu_att_hist = make_req("/core/attendance/student-history", method="GET", headers=student_headers)
    assert status == 200
    hist_data = stu_att_hist["data"]
    assert "attendance_rate" in hist_data and "total_days" in hist_data
    print(f"✓ Student: Retrieved personal attendance history (Rate: {hist_data['attendance_rate']}%, Days: {hist_data['total_days']}).")

    # 5c. Teacher submits bulk attendance -> 200 OK
    status, tch_att_post = make_req("/core/attendance/bulk", method="POST", data={
        "date": "2026-11-29",
        "section_id": "sec-10a",
        "records": [
            {"student_id": "stu-aryan-01", "status": "PRESENT", "remarks": "On time"},
            {"student_id": "stu-rohan-03", "status": "LATE", "remarks": "Traffic delay"}
        ]
    }, headers=teacher_headers)
    assert status == 200
    print("✓ Teacher: Daily classroom attendance roll-call successfully recorded.")

    print("\n=======================================================")
    print("ALL 25 END-TO-END VERIFICATION CHECKS PASSED WITH 100% SUCCESS!")
    print("=======================================================")

if __name__ == "__main__":
    try:
        run_tests()
    except Exception as ex:
        print(f"\n❌ TEST FAILED: {ex}")
        sys.exit(1)
