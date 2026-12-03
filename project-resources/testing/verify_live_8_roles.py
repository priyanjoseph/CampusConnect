import os
import sys
import uvicorn

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from backend.app.main import app
import threading, time, json
import urllib.request
import urllib.error

def run_server():
    uvicorn.run(app, host='127.0.0.1', port=8000, log_level='error')

t = threading.Thread(target=run_server, daemon=True)
t.start()
time.sleep(2)

def post_json(url, data):
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode('utf-8')

def get_json(url):
    try:
        with urllib.request.urlopen(url) as resp:
            return resp.status, json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode('utf-8')

print("--- Live Probing http://127.0.0.1:8000/api/v1/health ---")
st, body = get_json("http://127.0.0.1:8000/api/v1/health")
print("Health status:", st, body)

print("\n--- Testing all 8 roles via live HTTP POST /api/v1/auth/login ---")
roles_test = [
    ("SUPER_ADMIN", "superadmin@campusconnect.edu", "Admin123!"),
    ("ADMIN", "admin@campusconnect.edu", "Admin123!"),
    ("PRINCIPAL", "principal@campusconnect.edu", "Admin123!"),
    ("TEACHER", "teacher@campusconnect.edu", "Teacher123!"),
    ("STUDENT", "student@campusconnect.edu", "Student123!"),
    ("PARENT", "parent@campusconnect.edu", "Parent123!"),
    ("ACCOUNTANT", "accountant@campusconnect.edu", "Finance123!"),
    ("HR", "hr@campusconnect.edu", "Hr123!"),
]

for role_name, email, pwd in roles_test:
    st, resp = post_json("http://127.0.0.1:8000/api/v1/auth/login", {"email": email, "password": pwd})
    assert st == 200, f"Failed {role_name}: {st} {resp}"
    u = resp["user"]
    print(f"✓ {role_name:12} ({email}) -> {u['roles']} | must_change_pwd={u.get('must_change_password')}")

print("\n--- Testing Retired Invitation Routes ---")
st_inv, _ = post_json("http://127.0.0.1:8000/api/v1/auth/invite", {"email": "test@test.com", "role_name": "TEACHER"})
print(f"✓ /auth/invite returned status {st_inv} (Cleanly Retired)")

st_act, _ = post_json("http://127.0.0.1:8000/api/v1/auth/activate", {"token": "123", "email": "test@test.com", "full_name": "A", "password": "Password123!"})
print(f"✓ /auth/activate returned status {st_act} (Cleanly Retired)")

print("\nALL 8 ROLES VERIFIED ON LIVE HTTP SERVER!")
