import os
import sys
import json
import time
import urllib.request
import urllib.error
import uuid

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

BASE_URL = "http://127.0.0.1:8000"

def run_persistence_test():
    print("=================================================================")
    print("CAMPUSCONNECT ERP — END-TO-END DATA PERSISTENCE & ENV VERIFICATION")
    print("=================================================================")

    # 1. Login as Super Admin to get bearer token
    print("\n[Step 1] Authenticating as Super Admin via API...")
    login_url = f"{BASE_URL}/api/v1/auth/login"
    login_payload = json.dumps({
        "email": "superadmin@campusconnect.edu",
        "password": "Admin123!",
        "remember_me": True
    }).encode("utf-8")

    req = urllib.request.Request(
        login_url,
        data=login_payload,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        login_data = json.loads(resp.read().decode())
    
    token = login_data["access_token"]
    print(f"  Authentication successful! Bearer token obtained: {token[:15]}...")

    # 2. Create a new real Campus record
    test_code = f"TEST-{uuid.uuid4().hex[:6].upper()}"
    test_name = f"Verif Innovation Campus {test_code}"
    print(f"\n[Step 2] Creating new real ERP record: Campus '{test_name}' ({test_code})...")
    
    campus_payload = json.dumps({
        "name": test_name,
        "code": test_code,
        "city": "Austin",
        "state": "TX",
        "address": "100 Innovation Way",
        "phone": "+1-512-555-0199",
        "email": f"info.{test_code.lower()}@campusconnect.edu",
        "timezone": "America/Chicago",
        "status": "ACTIVE"
    }).encode("utf-8")

    create_req = urllib.request.Request(
        f"{BASE_URL}/api/v1/campuses",
        data=campus_payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        }
    )
    with urllib.request.urlopen(create_req) as resp:
        created_campus = json.loads(resp.read().decode())
    
    created_id = created_campus["id"]
    print(f"  Campus created successfully via API! ID: {created_id}")

    # 3. Retrieve the campus via GET /api/v1/campuses
    print("\n[Step 3] Retrieving campuses list via API...")
    get_req = urllib.request.Request(
        f"{BASE_URL}/api/v1/campuses",
        headers={"Authorization": f"Bearer {token}"}
    )
    with urllib.request.urlopen(get_req) as resp:
        campuses = json.loads(resp.read().decode())
    
    found_api = any(c["id"] == created_id for c in campuses)
    print(f"  Total campuses returned by API: {len(campuses)}")
    print(f"  Newly created campus found in API response: {found_api}")
    assert found_api, "Created campus was not found in API response!"

    # 4. Directly query database on disk
    print("\n[Step 4] Direct SQL query to verify physical database persistence on disk...")
    from backend.app.core.config import settings
    from backend.app.core.database import SessionLocal
    from sqlalchemy import text
    
    db = SessionLocal()
    try:
        row = db.execute(text("SELECT id, name, code, city FROM campuses WHERE id = :cid"), {"cid": created_id}).first()
        print(f"  Physical DB row retrieved: {row}")
        assert row is not None, "Record was NOT persisted in physical database!"
        assert row[2] == test_code, "Code in database does not match created code!"
    finally:
        db.close()

    print(f"\n[Step 5] Record '{test_name}' is confirmed physically persisted in: {settings.CANONICAL_DATABASE_URL}")
    print("\n>>> ALL PERSISTENCE AND API END-TO-END VERIFICATIONS PASSED (100%) <<<")
    return created_id

if __name__ == "__main__":
    run_persistence_test()
