import sys
import time
from playwright.sync_api import sync_playwright

def run_tests():
    print("=====================================================================")
    print("CAMPUSCONNECT ERP - NAVBAR LOGIN & LOGOUT VISIBILITY VERIFICATION")
    print("=====================================================================")

    results = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 800})
        page = context.new_page()

        # TEST 1: Public Website Logged Out
        print("\n--- Test 1: Public Website (Logged Out) ---")
        page.goto("http://localhost:5173/")
        page.wait_for_load_state("networkidle")
        time.sleep(1)

        # Check top-right header for Login and Logout buttons
        header = page.locator("header")
        login_btn = header.locator("a:has-text('Login')")
        logout_btn = header.locator("button:has-text('Logout')")

        login_visible = login_btn.is_visible()
        logout_visible = logout_btn.is_visible()

        print(f"  Public homepage Login button visible: {login_visible}")
        print(f"  Public homepage Logout button visible: {logout_visible}")
        assert login_visible, "FAILED: Login button should be visible on public homepage when logged out"
        assert not logout_visible, "FAILED: Logout button should NOT be visible when logged out"
        results.append(("Test 1: Public Website Logged Out -> Login visible, Logout hidden", "PASS"))

        # TEST 2: Login as Super Admin & verify role redirection
        print("\n--- Test 2: Login as Super Admin ---")
        page.goto("http://localhost:5173/login")
        page.wait_for_load_state("networkidle")

        page.fill("input[type='email']", "superadmin@campusconnect.edu")
        page.fill("input[type='password']", "Admin123!")
        page.click("button[type='submit']")

        page.wait_for_url("**/dashboard/super-admin", timeout=10000)
        page.wait_for_load_state("networkidle")
        time.sleep(1)
        print(f"  Current URL after login: {page.url}")
        assert "/dashboard/super-admin" in page.url, "FAILED: Did not redirect to /dashboard/super-admin"
        results.append(("Test 2: Login Super Admin -> Redirect to /dashboard/super-admin", "PASS"))

        # Helper to test dashboard top-right header
        def check_dashboard_navbar(role_name, path):
            print(f"\n--- Checking {role_name} Dashboard ({path}) ---")
            page.goto(f"http://localhost:5173{path}")
            page.wait_for_load_state("networkidle")
            time.sleep(1)

            dash_header = page.locator("header")
            # Look for any Login button or link in the header
            header_login = dash_header.locator("a:has-text('Login'), button:has-text('Login')")
            # Look for any direct Logout button in the header bar (outside profile dropdown)
            header_direct_logout = dash_header.locator("> div > button:has-text('Logout'), > div > button:has-text('Log Out')")

            has_login = header_login.count() > 0 and any(header_login.nth(i).is_visible() for i in range(header_login.count()))
            has_logout = header_direct_logout.count() > 0 and any(header_direct_logout.nth(i).is_visible() for i in range(header_direct_logout.count()))

            print(f"  {role_name} header Login button visible: {has_login}")
            print(f"  {role_name} header direct Logout button visible: {has_logout}")

            assert not has_login, f"FAILED: {role_name} navbar should NOT display Login button"
            assert not has_logout, f"FAILED: {role_name} navbar should NOT display direct Logout button"
            results.append((f"{role_name} Dashboard -> No Login or direct Logout in top-right navbar", "PASS"))

        # TEST 3: Super Admin Dashboard Navbar
        check_dashboard_navbar("Super Admin", "/dashboard/super-admin")

        # TEST 4: Teacher Dashboard Navbar
        check_dashboard_navbar("Teacher", "/dashboard/teacher")

        # TEST 5: Student Dashboard Navbar
        check_dashboard_navbar("Student", "/dashboard/student")

        # TEST 6: Accountant Dashboard Navbar
        check_dashboard_navbar("Accountant", "/dashboard/finance")

        # TEST 7: School Admin Dashboard Navbar
        check_dashboard_navbar("Admin", "/dashboard/admin")

        # TEST 8: Refreshing Dashboard Page does not cause Login/Logout buttons to appear
        print("\n--- Test 8: Refreshing Dashboard Page ---")
        page.reload()
        page.wait_for_load_state("networkidle")
        time.sleep(1)
        dash_header = page.locator("header")
        header_login = dash_header.locator("a:has-text('Login'), button:has-text('Login')")
        has_login = header_login.count() > 0 and any(header_login.nth(i).is_visible() for i in range(header_login.count()))
        assert not has_login, "FAILED: Refreshing dashboard caused Login button to appear"
        results.append(("Test 8: Refreshing Dashboard -> No Login button appears", "PASS"))

        # TEST 9: Public Website while Logged In
        print("\n--- Test 9: Public Website while Logged In ---")
        page.goto("http://localhost:5173/")
        page.wait_for_load_state("networkidle")
        time.sleep(1)

        pub_header = page.locator("header")
        pub_login = pub_header.locator("a:has-text('Login')")
        pub_logout = pub_header.locator("button:has-text('Logout')")
        pub_dashboard = pub_header.locator("a:has-text('Dashboard')")

        pub_login_vis = pub_login.count() > 0 and pub_login.first.is_visible()
        pub_logout_vis = pub_logout.count() > 0 and pub_logout.first.is_visible()
        pub_dash_vis = pub_dashboard.count() > 0 and pub_dashboard.first.is_visible()

        print(f"  Public website (logged in) Login button visible: {pub_login_vis}")
        print(f"  Public website (logged in) Logout button visible: {pub_logout_vis}")
        print(f"  Public website (logged in) Dashboard button visible: {pub_dash_vis}")

        assert not pub_login_vis, "FAILED: Public website should NOT show Login button when logged in"
        assert pub_logout_vis, "FAILED: Public website should show Logout button when logged in"
        assert pub_dash_vis, "FAILED: Public website should show Go to Dashboard button when logged in"
        results.append(("Test 9: Public Website Logged In -> Logout visible, Login hidden", "PASS"))

        # TEST 10: Logout from Public Website & Dynamic Update
        print("\n--- Test 10: Logout from Public Website ---")
        pub_logout.first.click()
        time.sleep(1.5)
        page.wait_for_load_state("networkidle")

        print(f"  Current URL after clicking Logout: {page.url}")
        pub_header = page.locator("header")
        pub_login = pub_header.locator("a:has-text('Login')")
        pub_logout = pub_header.locator("button:has-text('Logout')")

        pub_login_vis = pub_login.count() > 0 and pub_login.first.is_visible()
        pub_logout_vis = pub_logout.count() > 0 and pub_logout.first.is_visible()

        print(f"  After logout Login button visible: {pub_login_vis}")
        print(f"  After logout Logout button visible: {pub_logout_vis}")

        assert pub_login_vis, "FAILED: After logout, Login button should be visible"
        assert not pub_logout_vis, "FAILED: After logout, Logout button should NOT be visible"
        results.append(("Test 10: Logout on Public Website -> Dynamic switch to Login button", "PASS"))

        # TEST 11: Teacher Login & Dashboard Profile Logout Redirection
        print("\n--- Test 11: Teacher Login and Profile Dropdown Logout Redirection ---")
        page.goto("http://localhost:5173/login")
        page.wait_for_load_state("networkidle")

        page.fill("input[type='email']", "teacher@campusconnect.edu")
        page.fill("input[type='password']", "Admin123!")
        page.click("button[type='submit']")

        page.wait_for_url("**/dashboard/teacher", timeout=10000)
        page.wait_for_load_state("networkidle")
        time.sleep(1)

        print(f"  Current URL: {page.url}")
        assert "/dashboard/teacher" in page.url, "FAILED: Teacher did not redirect to /dashboard/teacher"

        # Check Teacher header
        dash_header = page.locator("header")
        header_login = dash_header.locator("a:has-text('Login')")
        assert header_login.count() == 0 or not header_login.first.is_visible(), "FAILED: Teacher header has Login button"

        # Open profile dropdown
        profile_btn = dash_header.locator("button[aria-label='User profile and role switcher']")
        profile_btn.click()
        time.sleep(0.5)

        # Click Log Out in dropdown
        profile_logout_btn = dash_header.locator("button:has-text('Log Out')")
        assert profile_logout_btn.is_visible(), "FAILED: Log Out button not visible in profile dropdown"
        profile_logout_btn.click()
        time.sleep(1.5)

        print(f"  URL after profile dropdown Logout: {page.url}")
        assert page.url.rstrip("/") == "http://localhost:5173", f"FAILED: Did not redirect to public homepage / (got {page.url})"

        # Check homepage navbar shows Login
        pub_header = page.locator("header")
        pub_login = pub_header.locator("a:has-text('Login')")
        assert pub_login.is_visible(), "FAILED: Public website does not show Login button after dashboard logout"
        results.append(("Test 11: Teacher Login & Profile Dropdown Logout -> Redirects to / with Login visible", "PASS"))

        # TEST 12: Direct Protected Route URL Access while Logged Out
        print("\n--- Test 12: Direct Dashboard URL Access while Logged Out ---")
        page.goto("http://localhost:5173/dashboard/super-admin")
        page.wait_for_load_state("networkidle")
        time.sleep(1)
        print(f"  Direct access redirected URL: {page.url}")
        assert "/login" in page.url, f"FAILED: Direct unauthenticated access did not redirect to /login (got {page.url})"
        results.append(("Test 12: Direct unauthenticated URL -> Redirects to /login", "PASS"))

        browser.close()

    print("\n=====================================================================")
    print("ALL VERIFICATION TESTS SUMMARY:")
    print("=====================================================================")
    all_passed = True
    for desc, status in results:
        print(f"  [{status}] {desc}")
        if status != "PASS":
            all_passed = False

    if all_passed:
        print("\n>>> ALL 12 TESTS PASSED PERFECTLY (100% SUCCESS) <<<")
    else:
        print("\n>>> SOME TESTS FAILED <<<")
        sys.exit(1)

if __name__ == "__main__":
    run_tests()
