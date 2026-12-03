import os
import sys
import re
import json
from fastapi.testclient import TestClient

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from backend.app.main import app

def test_frontend_navigation_and_routes():
    # 1. Verify Campuses removed from ADMIN navigation
    with open(os.path.join(ROOT_DIR, "frontend/src/config/navigation.ts"), "r", encoding="utf-8") as f:
        nav_content = f.read()

    # In ADMIN navigation block, adm-campuses should NOT exist
    admin_match = re.search(r'\n  ADMIN:\s*\[([\s\S]*?)\],\s*\n  SCHOOL_ADMIN:', nav_content)
    assert admin_match, "ADMIN navigation block not found"
    assert "adm-campuses" not in admin_match.group(1), "adm-campuses still present in ADMIN navigation!"
    assert "'/campuses'" not in admin_match.group(1), "'/campuses' still present in ADMIN navigation!"

    # In SCHOOL_ADMIN navigation block, campuses should not exist
    sa_match = re.search(r'\n  SCHOOL_ADMIN:\s*\[([\s\S]*?)\],\s*\n  TEACHER:', nav_content)
    assert sa_match, "SCHOOL_ADMIN navigation block not found"
    assert "campuses" not in sa_match.group(1).lower(), "campuses found in SCHOOL_ADMIN navigation!"

    # Both must have Admissions and Student Management
    assert "adm-admissions" in admin_match.group(1)
    assert "adm-students" in admin_match.group(1)
    assert "pa-admissions" in sa_match.group(1)
    assert "pa-students" in sa_match.group(1)

    # 2. Check App.tsx route permissions
    with open(os.path.join(ROOT_DIR, "frontend/src/App.tsx"), "r", encoding="utf-8") as f:
        app_content = f.read()

    # /campuses must only allow SUPER_ADMIN
    campuses_match = re.search(r'path="/campuses"[\s\S]*?<ProtectedRoute allowedRoles=\{(\[[^\]]*\])\}>', app_content)
    assert campuses_match, "Route /campuses not found"
    allowed_campuses = campuses_match.group(1)
    assert "'SUPER_ADMIN'" in allowed_campuses and "'ADMIN'" not in allowed_campuses and "'SCHOOL_ADMIN'" not in allowed_campuses

    # /admissions and /students must allow SCHOOL_ADMIN and ADMIN
    adm_match = re.search(r'path="/admissions"[\s\S]*?<ProtectedRoute allowedRoles=\{(\[[^\]]*\])\}>', app_content)
    assert adm_match
    assert "'SCHOOL_ADMIN'" in adm_match.group(1) and "'ADMIN'" in adm_match.group(1)

    stu_match = re.search(r'path="/students"[\s\S]*?<ProtectedRoute allowedRoles=\{(\[[^\]]*\])\}>', app_content)
    assert stu_match
    assert "'SCHOOL_ADMIN'" in stu_match.group(1) and "'ADMIN'" in stu_match.group(1)

    # 3. Check CommunicationPage.tsx
    with open(os.path.join(ROOT_DIR, "frontend/src/pages/communication/CommunicationPage.tsx"), "r", encoding="utf-8") as f:
        comm_content = f.read()

    assert "hideDirectMessages = user?.roles.some(r => ['TEACHER', 'SCHOOL_ADMIN', 'ADMIN'].includes(r));" in comm_content
    assert "!hideDirectMessages && (" in comm_content
    assert "!hideDirectMessages && activeTab === 'messages'" in comm_content

    print("PASS: Frontend navigation, routes, and communication role isolation verified.")


def test_school_admin_backend_apis():
    client = TestClient(app)

    from backend.app.core.security import create_access_token
    token = create_access_token(
        data={
            "sub": "usr-admin-08",
            "email": "admin@campusconnect.edu",
            "roles": ["ADMIN", "SCHOOL_ADMIN"],
            "permissions": ["all"],
            "active_campus_id": "c-downtown-01"
        }
    )
    headers = {
        "Authorization": f"Bearer {token}",
        "X-Campus-Id": "c-downtown-01"
    }

    # 1. Admissions Applications
    apps_res = client.get("/api/v1/core/admissions/applications", headers=headers)
    assert apps_res.status_code == 200, f"Get applications failed: {apps_res.text}"
    apps_data = apps_res.json()["data"]
    assert len(apps_data) > 0, "No applications returned"
    first_app = apps_data[0]
    assert "studentName" in first_app and "applicationNumber" in first_app
    print(f"PASS: Admissions applications accessible. Count: {len(apps_data)}")

    # 2. Create Application
    new_app_res = client.post("/api/v1/core/admissions/applications", headers=headers, json={
        "studentName": "Alex Johnson",
        "gradeApplying": "Grade 10",
        "parentName": "Robert Johnson",
        "parentEmail": "rjohnson@example.com",
        "parentPhone": "+1 555-0987",
        "address": "456 Oak Avenue"
    })
    assert new_app_res.status_code == 201, f"Create application failed: {new_app_res.text}"
    created_app = new_app_res.json()["data"]
    app_id = created_app["id"]
    print(f"PASS: Create application successful. ID: {app_id}")

    # 3. Update Application Status
    status_res = client.patch(f"/api/v1/core/admissions/applications/{app_id}/status", headers=headers, json={
        "status": "APPROVED",
        "reviewNotes": "All prerequisite criteria satisfied"
    })
    assert status_res.status_code == 200, f"Status update failed: {status_res.text}"
    assert status_res.json()["data"]["status"] == "APPROVED"
    print("PASS: Application status updated to APPROVED")

    # 4. Enroll Applicant
    enroll_res = client.post(f"/api/v1/core/admissions/applications/{app_id}/enroll", headers=headers)
    assert enroll_res.status_code == 200, f"Enroll failed: {enroll_res.text}"
    enroll_data = enroll_res.json()
    assert "student_id" in enroll_data and "admission_number" in enroll_data
    print(f"PASS: Applicant enrolled. Student ID: {enroll_data['student_id']}, Adm No: {enroll_data['admission_number']}")

    # 5. Student Management
    students_res = client.get("/api/v1/core/students", headers=headers)
    assert students_res.status_code == 200, f"Get students failed: {students_res.text}"
    students_list = students_res.json()["data"]
    assert len(students_list) > 0, "No students returned"
    first_stu = students_list[0]
    assert "firstName" in first_stu and "admissionNumber" in first_stu
    print(f"PASS: Students list accessible. Count: {len(students_list)}")

    # 6. Create Student
    create_stu_res = client.post("/api/v1/core/students", headers=headers, json={
        "firstName": "Chloe",
        "lastName": "Bennett",
        "classGrade": "Grade 10",
        "section": "A",
        "gender": "Female",
        "emergencyPhone": "+1 555-0811",
        "address": "789 Pine Road"
    })
    assert create_stu_res.status_code == 201, f"Create student failed: {create_stu_res.text}"
    new_student = create_stu_res.json()["data"]
    stu_id = new_student["id"]
    print(f"PASS: Student created successfully. ID: {stu_id}")

    # 7. Student 360 Profile
    s360_res = client.get(f"/api/v1/core/students/{stu_id}/360", headers=headers)
    assert s360_res.status_code == 200, f"Get student 360 failed: {s360_res.text}"
    s360_data = s360_res.json()["data"]
    assert "student" in s360_data and "guardians" in s360_data and "medicalRecord" in s360_data
    print("PASS: Student 360 profile loaded with complete guardian and academic context")

    # 8. Update Student Detail
    update_stu_res = client.put(f"/api/v1/core/students/{stu_id}", headers=headers, json={
        "firstName": "Chloe",
        "lastName": "Bennett-Smith",
        "status": "ACTIVE",
        "emergencyPhone": "+1 555-0999"
    })
    assert update_stu_res.status_code == 200, f"Update student failed: {update_stu_res.text}"
    assert update_stu_res.json()["data"]["lastName"] == "Bennett-Smith"
    print("PASS: Student record updated successfully")

    # 9. Reports & Analytics
    analytics_res = client.get("/api/v1/reports/analytics", headers=headers)
    assert analytics_res.status_code == 200, f"Analytics failed: {analytics_res.text}"
    kpis = analytics_res.json()["kpis"]
    assert "totalStudents" in kpis and "totalTeachers" in kpis and "totalAdmissions" in kpis
    print(f"PASS: Reports analytics overview loaded. Total Students: {kpis['totalStudents']}, Total Teachers: {kpis['totalTeachers']}")

    # 10. Financial Report
    fin_res = client.get("/api/v1/reports/financial", headers=headers)
    assert fin_res.status_code == 200, f"Financial report failed: {fin_res.text}"
    assert "totals" in fin_res.json()
    print("PASS: Financial report authorized for School Admin")

    # 11. Export CSV
    csv_res = client.get("/api/v1/reports/export/csv?report_type=students", headers=headers)
    assert csv_res.status_code == 200, f"Export CSV failed: {csv_res.text}"
    assert "Admission No" in csv_res.text
    print("PASS: Student CSV export generated successfully")

    # 12. Security & Campus Isolation Check:
    cross_campus_headers = {
        "Authorization": f"Bearer {token}",
        "X-Campus-Id": "c-northfield-02"
    }
    cross_res = client.get("/api/v1/core/students", headers=cross_campus_headers)
    for s in cross_res.json().get("data", []):
        assert s["campusId"] == "c-downtown-01", f"Data leak detected! Found record from {s['campusId']}"
    print("PASS: Campus data isolation verified — School Admin cannot see another school's private records!")

if __name__ == "__main__":
    test_frontend_navigation_and_routes()
    test_school_admin_backend_apis()
    print("\nALL SCHOOL ADMIN OVERHAUL TESTS PASSED WITH 100% SUCCESS!")


