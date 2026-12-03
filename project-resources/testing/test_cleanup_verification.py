import os
import json
import re

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

def test_teacher_communication_cleanup():
    with open(os.path.join(ROOT_DIR, "frontend/src/pages/communication/CommunicationPage.tsx"), "r", encoding="utf-8") as f:
        content = f.read()
    
    assert "const isTeacher = user?.roles[0] === 'TEACHER';" in content, "isTeacher check missing"
    assert "!isTeacher && activeTab === 'messages'" in content, "Direct messages tab still accessible to teacher"
    assert "Direct Parent–Teacher Messages" in content or "Direct Parent-Teacher Messages" in content
    # Ensure compose button is hidden for teachers
    assert "!isTeacher && (" in content, "Teacher condition missing for action buttons"
    print("PASS: Teacher Announcements & Communication clean-up verified.")

def test_teacher_attendance_cleanup():
    with open(os.path.join(ROOT_DIR, "frontend/src/pages/attendance/AttendancePage.tsx"), "r", encoding="utf-8") as f:
        content = f.read()
    
    # Check that "Apply Leave" button was removed
    assert "Apply Leave" not in content, "'Apply Leave' button found in AttendancePage"
    assert "showLeaveModal" not in content, "'showLeaveModal' still exists in AttendancePage"
    assert "handleSaveAttendance" in content, "handleSaveAttendance must be preserved"
    print("PASS: Teacher Attendance clean-up verified.")

def test_teacher_academics_cleanup():
    with open(os.path.join(ROOT_DIR, "frontend/src/pages/academics/AcademicsPage.tsx"), "r", encoding="utf-8") as f:
        content = f.read()
    
    assert "const isTeacher = user?.roles[0] === 'TEACHER';" in content, "isTeacher check missing in AcademicsPage"
    # Allocations and Years tabs hidden for teacher
    assert "!isTeacher && (" in content
    assert "!isTeacher && activeTab === 'allocations'" in content
    assert "!isTeacher && activeTab === 'years'" in content
    assert "!isTeacher && showAllocModal" in content
    print("PASS: Teacher Academics (My Classes) clean-up verified.")

def test_super_admin_navigation_cleanup():
    with open(os.path.join(ROOT_DIR, "frontend/src/config/navigation.ts"), "r", encoding="utf-8") as f:
        content = f.read()
    
    # Extract SUPER_ADMIN navigation block
    sa_match = re.search(r'SUPER_ADMIN:\s*\[([\s\S]*?)\],\s*ADMIN:', content)
    assert sa_match, "SUPER_ADMIN navigation block not found"
    sa_block = sa_match.group(1)

    forbidden_ids = [
        'sa-academics',
        'sa-timetable',
        'sa-attendance',
        'sa-assignments',
        'sa-examinations',
        'sa-finance',
        'sa-hr',
        'sa-operations',
        'sa-communication'
    ]

    for fid in forbidden_ids:
        assert fid not in sa_block, f"Forbidden item {fid} still present in SUPER_ADMIN navigation!"

    required_ids = [
        'sa-overview',
        'sa-users',
        'sa-approvals',
        'sa-campuses',
        'sa-admissions',
        'sa-students',
        'sa-staff',
        'sa-reports',
        'sa-ai',
        'sa-audit',
        'sa-settings'
    ]

    for rid in required_ids:
        assert rid in sa_block, f"Required item {rid} missing from SUPER_ADMIN navigation!"

    print("PASS: Super Admin navigation 9-module removal verified.")

def test_super_admin_routes_and_protected_route():
    with open(os.path.join(ROOT_DIR, "frontend/src/components/common/ProtectedRoute.tsx"), "r", encoding="utf-8") as f:
        prot_content = f.read()
    
    assert "user.roles.includes('SUPER_ADMIN') ||" not in prot_content, "Hardcoded Super Admin bypass still present in ProtectedRoute!"
    assert "const hasRole = user.roles.some((r) => allowedRoles.includes(r));" in prot_content, "Correct RBAC check missing in ProtectedRoute"

    with open(os.path.join(ROOT_DIR, "frontend/src/App.tsx"), "r", encoding="utf-8") as f:
        app_content = f.read()

    # Verify the 9 routes do NOT include SUPER_ADMIN
    nine_routes = [
        ('/academics', "Module 4: Academic Configuration"),
        ('/timetable', "Module 5: Timetable Engine"),
        ('/attendance', "Module 6: Attendance Register"),
        ('/assignments', "Module 7: Coursework & LMS"),
        ('/examinations', "Module 8: Examinations & Report Cards"),
        ('/finance', "Module 9: Fee Ledger & Billing"),
        ('/hr', "Module 10: Staff HR & Payroll"),
        ('/operations', "Module 11: Campus Operations"),
        ('/communication', "Module 13: Omnichannel Communication"),
    ]

    for path, comment in nine_routes:
        # Regex to find route definition
        pattern = rf'path="{path}"[\s\S]*?<ProtectedRoute allowedRoles=\{{\[([^\]]*)\]\}}>'
        match = re.search(pattern, app_content)
        assert match, f"Route {path} not found in App.tsx"
        roles_str = match.group(1)
        assert "'SUPER_ADMIN'" not in roles_str and '"SUPER_ADMIN"' not in roles_str, f"SUPER_ADMIN still allowed in route {path}: {roles_str}"
        print(f"PASS: Verified route {path} excludes SUPER_ADMIN. Allowed: {roles_str.strip()}")

    print("PASS: All Super Admin route restrictions verified.")

if __name__ == "__main__":
    test_teacher_communication_cleanup()
    test_teacher_attendance_cleanup()
    test_teacher_academics_cleanup()
    test_super_admin_navigation_cleanup()
    test_super_admin_routes_and_protected_route()
    print("\nALL CLEANUP TESTS PASSED WITH 100% SUCCESS!")
