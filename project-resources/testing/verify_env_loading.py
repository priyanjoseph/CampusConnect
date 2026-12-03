import os
import sys

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

def verify_backend_env():
    print("=================================================================")
    print("1. VERIFYING BACKEND ENVIRONMENT LOADING")
    print("=================================================================")
    
    from backend.app.core.config import settings
    
    print(f"  PROJECT_NAME:               {settings.PROJECT_NAME}")
    print(f"  VERSION:                    {settings.VERSION}")
    print(f"  ENVIRONMENT:                {settings.ENVIRONMENT}")
    print(f"  HOST:                       {settings.HOST}")
    print(f"  PORT:                       {settings.PORT}")
    print(f"  API_V1_STR:                 {settings.API_V1_STR}")
    print(f"  DATABASE_URL:               {settings.DATABASE_URL}")
    print(f"  ALGORITHM:                  {settings.ALGORITHM}")
    print(f"  ACCESS_TOKEN_EXPIRE_MINUTES:{settings.ACCESS_TOKEN_EXPIRE_MINUTES}")
    print(f"  REFRESH_TOKEN_EXPIRE_DAYS:  {settings.REFRESH_TOKEN_EXPIRE_DAYS}")
    print(f"  REDIS_URL:                  {settings.REDIS_URL}")
    print(f"  CORS ORIGINS COUNT:         {len(settings.BACKEND_CORS_ORIGINS)}")
    
    # Check secrets exist without printing them in cleartext
    has_secret = bool(settings.SECRET_KEY and len(settings.SECRET_KEY) >= 32)
    print(f"  SECRET_KEY configured (>=32 chars): {has_secret}")
    assert has_secret, "SECRET_KEY is missing or too short!"

    print("\n=================================================================")
    print("2. VERIFYING DATABASE CONNECTION VIA BACKEND ENGINE")
    print("=================================================================")
    
    from backend.app.core.database import SessionLocal, engine
    from sqlalchemy import text
    
    db = SessionLocal()
    try:
        result = db.execute(text("SELECT count(*) FROM users")).scalar()
        print(f"  Database connected successfully!")
        print(f"  Total users in database: {result}")
        assert result > 0, "Users table is empty!"
        
        campus_count = db.execute(text("SELECT count(*) FROM campuses")).scalar()
        print(f"  Total campuses in database: {campus_count}")
        
    finally:
        db.close()

    print("\n=================================================================")
    print("3. VERIFYING BACKEND HTTP ENDPOINTS (LIVE SERVER)")
    print("=================================================================")
    
    import urllib.request
    import json
    
    try:
        req = urllib.request.urlopen("http://127.0.0.1:8000/")
        root_data = json.loads(req.read().decode())
        print(f"  Root endpoint GET / response: {root_data}")
        assert root_data["api_v1"] == "/api/v1"
        
        req_health = urllib.request.urlopen("http://127.0.0.1:8000/api/v1/health")
        health_data = json.loads(req_health.read().decode())
        print(f"  Health endpoint GET /api/v1/health response: {health_data}")
        assert health_data["status"] in ["HEALTHY", "ok"]
        assert health_data["database"] == "CONNECTED"
    except Exception as e:
        print(f"  HTTP request error: {e}")
        raise e

    print("\n>>> ALL BACKEND & DATABASE ENVIRONMENT VERIFICATIONS PASSED <<<")

if __name__ == "__main__":
    verify_backend_env()
