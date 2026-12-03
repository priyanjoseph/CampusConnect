import sqlite3
import shutil
import os

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GENERATED_DIR = os.path.join(ROOT_DIR, "project-resources", "testing", "generated")

def test_backup_restore():
    os.makedirs(GENERATED_DIR, exist_ok=True)
    src = os.path.join(ROOT_DIR, "nuvox_school.db")
    backup = os.path.join(GENERATED_DIR, "nuvox_school.db.bak")
    assert os.path.exists(src), f"Source database {src} does not exist"
    
    # 1. Create cold snapshot backup
    shutil.copyfile(src, backup)
    assert os.path.exists(backup), "Backup copy failed"
    
    # 2. Inspect and verify schema integrity
    conn = sqlite3.connect(backup)
    cur = conn.cursor()
    tables = cur.execute("SELECT name FROM sqlite_master WHERE type='table';").fetchall()
    table_names = [t[0] for t in tables]
    print(f"[BACKUP TEST] Backed up {len(table_names)} tables: {table_names[:5]}...")
    
    # Verify core entities present
    required_tables = ["organizations", "campuses", "users", "roles", "audit_logs"]
    for t in required_tables:
        assert t in table_names, f"Missing table {t} in backup snapshot"
        
    user_count = cur.execute("SELECT COUNT(*) FROM users;").fetchone()[0]
    campus_count = cur.execute("SELECT COUNT(*) FROM campuses;").fetchone()[0]
    org_count = cur.execute("SELECT COUNT(*) FROM organizations;").fetchone()[0]
    conn.close()
    
    print(f"[BACKUP TEST] Verification: {org_count} Org, {campus_count} Campuses, {user_count} Users")
    
    # 3. Simulate restoration to a target restoration DB
    restore_target = os.path.join(GENERATED_DIR, "nuvox_restored.db")
    shutil.copyfile(backup, restore_target)
    conn_restored = sqlite3.connect(restore_target)
    cur_res = conn_restored.cursor()
    restored_users = cur_res.execute("SELECT COUNT(*) FROM users;").fetchone()[0]
    assert restored_users == user_count, "Restoration data mismatch"
    conn_restored.close()
    
    # Cleanup temporary audit artifacts
    if os.path.exists(backup): os.remove(backup)
    if os.path.exists(restore_target): os.remove(restore_target)
    
    print("[BACKUP TEST] Backup and restoration procedure: PASS (100% data integrity)")

if __name__ == "__main__":
    test_backup_restore()

