import os
import sys
import tempfile
import pytest
from fastapi.testclient import TestClient

# Ensure the backend directory is in python path
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.append(backend_dir)

import db_store
import auth_utils

# Create temporary file for users fallback testing
temp_users_fd, temp_users_path = tempfile.mkstemp(suffix=".json")
os.close(temp_users_fd)

# Monkeypatch users file and disable MongoDB for isolated local testing
db_store.USERS_FILE = temp_users_path
db_store.db = None  # Force local JSON fallback mode for deterministic testing

# Now import app to ensure the monkeypatches are active during initialization
from main import app

client = TestClient(app)

@pytest.fixture(autouse=True)
def clean_database():
    """Wipes the mock users file and re-seeds the initial super admin before each test."""
    if os.path.exists(temp_users_path):
        os.remove(temp_users_path)
    # Re-run seeding
    db_store._seed_super_admin()
    yield
    if os.path.exists(temp_users_path):
        try:
            os.remove(temp_users_path)
        except OSError:
            pass

def test_super_admin_seeding():
    """Verify that Super Admin account is seeded on startup."""
    super_admin = db_store.db_get_user_by_email("superadmin@aarmarks.com")
    assert super_admin is not None
    assert super_admin["role"] == "SUPER_ADMIN"
    assert super_admin["status"] == "Active"
    assert auth_utils.verify_password("Admin@123", super_admin["password_hash"])

def test_jwt_generation_and_verification():
    """Tests JWT creation and signature verification utilities."""
    payload = {"id": "test-id", "email": "test@example.com", "role": "USER"}
    token = auth_utils.create_access_token(payload)
    decoded = auth_utils.verify_access_token(token)
    assert decoded is not None
    assert decoded["email"] == "test@example.com"
    assert decoded["role"] == "USER"
    assert decoded["id"] == "test-id"

def get_auth_headers(email: str, password: str = "Admin@123") -> dict:
    """Helper to get authentication headers for a user."""
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    token = response.json()["token"]
    return {"Authorization": f"Bearer {token}"}

def create_user_helper(headers: dict, email: str, role: str, first_name: str = "Test", password: str = "Pass@123") -> dict:
    """Helper to call create member API."""
    data = {
        "first_name": first_name,
        "last_name": "User",
        "designation": "Writer",
        "email": email,
        "phone": "+1999999999",
        "password": password,
        "role": role
    }
    return client.post("/api/team/members", json=data, headers=headers)

def test_rbac_creation_guards():
    """Verify who can create which roles."""
    super_admin_headers = get_auth_headers("superadmin@aarmarks.com")
    
    # 1. Super Admin can create Admin
    r1 = create_user_helper(super_admin_headers, "admin1@example.com", "ADMIN", "AdminOne")
    assert r1.status_code == 200
    assert r1.json()["role"] == "ADMIN"
    
    # 2. Super Admin can create User
    r2 = create_user_helper(super_admin_headers, "user1@example.com", "USER", "UserOne")
    assert r2.status_code == 200
    assert r2.json()["role"] == "USER"

    # Get Admin headers
    admin_headers = get_auth_headers("admin1@example.com", "Pass@123")
    
    # 3. Admin can create User
    r3 = create_user_helper(admin_headers, "user2@example.com", "USER", "UserTwo")
    assert r3.status_code == 200
    assert r3.json()["role"] == "USER"
    
    # 4. Admin CANNOT create Admin
    r4 = create_user_helper(admin_headers, "admin2@example.com", "ADMIN", "AdminTwo")
    assert r4.status_code == 403
    assert "Only a Super Admin is authorized" in r4.json()["detail"]

    # 5. Get User headers
    user_headers = get_auth_headers("user1@example.com", "Pass@123")
    
    # 6. Standard User CANNOT create any members
    r5 = create_user_helper(user_headers, "user3@example.com", "USER", "UserThree")
    assert r5.status_code == 403
    assert "Access denied" in r5.json()["detail"]

    # 7. No one (including Super Admin) can create a SUPER_ADMIN via the endpoint
    r6 = create_user_helper(super_admin_headers, "super2@example.com", "SUPER_ADMIN", "SuperTwo")
    assert r6.status_code == 403
    assert "Creating SUPER_ADMIN accounts is disabled." in r6.json()["detail"]

def test_duplicate_email_prevention():
    """Verify unique email checks on create member endpoint."""
    super_admin_headers = get_auth_headers("superadmin@aarmarks.com")
    
    # Create first user
    r1 = create_user_helper(super_admin_headers, "duplicate@example.com", "USER")
    assert r1.status_code == 200
    
    # Try to create second user with same email
    r2 = create_user_helper(super_admin_headers, "duplicate@example.com", "USER")
    assert r2.status_code == 400
    assert "already exists" in r2.json()["detail"]

def test_list_members_search_and_filter():
    """Verify list API and search/filter parameters."""
    super_admin_headers = get_auth_headers("superadmin@aarmarks.com")
    
    # Create two users
    create_user_helper(super_admin_headers, "writer@example.com", "USER", "AliceWriter")
    create_user_helper(super_admin_headers, "editor@example.com", "ADMIN", "BobEditor")
    
    # List all
    r = client.get("/api/team/members", headers=super_admin_headers)
    assert r.status_code == 200
    members = r.json()
    # Should contain superadmin, writer, editor
    assert len(members) >= 3
    
    # Filter by role
    r_filter = client.get("/api/team/members?role=ADMIN", headers=super_admin_headers)
    assert r_filter.status_code == 200
    admin_members = r_filter.json()
    assert all(m["role"] == "ADMIN" for m in admin_members)
    
    # Search filter
    r_search = client.get("/api/team/members?search=Alice", headers=super_admin_headers)
    assert r_search.status_code == 200
    searched = r_search.json()
    assert len(searched) == 1
    assert searched[0]["first_name"] == "AliceWriter"

def test_update_member_rbac_restrictions():
    """Verify update validations and security controls."""
    super_admin_headers = get_auth_headers("superadmin@aarmarks.com")
    
    # Create Admin and User
    admin_user = create_user_helper(super_admin_headers, "admin-upd@example.com", "ADMIN", "AdminUpd").json()
    regular_user = create_user_helper(super_admin_headers, "user-upd@example.com", "USER", "UserUpd").json()
    
    # 1. Super Admin can update Admin
    update_data = {
        "first_name": "AdminUpdNew",
        "last_name": "User",
        "designation": "Lead Editor",
        "phone": "+1999888777",
        "role": "ADMIN",
        "status": "Active"
    }
    r = client.put(f"/api/team/members/{admin_user['id']}", json=update_data, headers=super_admin_headers)
    assert r.status_code == 200
    assert r.json()["first_name"] == "AdminUpdNew"
    assert r.json()["designation"] == "Lead Editor"

    # Get Admin headers
    admin_headers = get_auth_headers("admin-upd@example.com", "Pass@123")
    
    # 2. Admin CANNOT update Super Admin profile
    super_admin_id = db_store.db_get_user_by_email("superadmin@aarmarks.com")["id"]
    r_sa_update = client.put(f"/api/team/members/{super_admin_id}", json=update_data, headers=admin_headers)
    assert r_sa_update.status_code == 403
    assert "not authorized to modify a Super Admin" in r_sa_update.json()["detail"]
    
    # 3. Admin CANNOT escalate standard user to ADMIN
    escalate_data = update_data.copy()
    escalate_data["role"] = "ADMIN"
    r_esc = client.put(f"/api/team/members/{regular_user['id']}", json=escalate_data, headers=admin_headers)
    assert r_esc.status_code == 403
    assert "Only Super Admins can promote users to Admin." in r_esc.json()["detail"]

def test_delete_member_rbac_restrictions():
    """Verify delete validations and limits."""
    super_admin_headers = get_auth_headers("superadmin@aarmarks.com")
    
    # Create Admin and User
    admin_user = create_user_helper(super_admin_headers, "admin-del@example.com", "ADMIN", "AdminDel").json()
    regular_user = create_user_helper(super_admin_headers, "user-del@example.com", "USER", "UserDel").json()
    
    admin_headers = get_auth_headers("admin-del@example.com", "Pass@123")
    
    # 1. Admin CANNOT delete another ADMIN
    r1 = client.delete(f"/api/team/members/{admin_user['id']}", headers=admin_headers)
    # Here, it is self-deletion block or admin delete admin block. Let's try deleting another admin.
    admin_user2 = create_user_helper(super_admin_headers, "admin-del2@example.com", "ADMIN", "AdminDel2").json()
    r2 = client.delete(f"/api/team/members/{admin_user2['id']}", headers=admin_headers)
    assert r2.status_code == 403
    assert "Only a Super Admin can delete Admin accounts." in r2.json()["detail"]
    
    # 2. Admin CANNOT delete Super Admin
    super_admin_id = db_store.db_get_user_by_email("superadmin@aarmarks.com")["id"]
    r3 = client.delete(f"/api/team/members/{super_admin_id}", headers=admin_headers)
    assert r3.status_code == 403
    
    # 3. Admin CAN delete standard user
    r4 = client.delete(f"/api/team/members/{regular_user['id']}", headers=admin_headers)
    assert r4.status_code == 200
    assert r4.json()["status"] == "success"

    # 4. Super Admin CANNOT delete self (lockout protection)
    r5 = client.delete(f"/api/team/members/{super_admin_id}", headers=super_admin_headers)
    assert r5.status_code == 400
    assert "Self-deletion is blocked" in r5.json()["detail"]

def test_toggle_status_and_disabled_login():
    """Verify toggle-status and block inactive users from accessing APIs."""
    super_admin_headers = get_auth_headers("superadmin@aarmarks.com")
    
    # Create standard user
    user_data = create_user_helper(super_admin_headers, "active-user@example.com", "USER", "ToggleUser").json()
    user_id = user_data["id"]
    
    # Verify they can log in
    active_headers = get_auth_headers("active-user@example.com", "Pass@123")
    assert active_headers is not None
    
    # 1. Toggle status to Inactive
    r_toggle1 = client.post(f"/api/team/members/{user_id}/toggle-status", headers=super_admin_headers)
    assert r_toggle1.status_code == 200
    assert r_toggle1.json()["status"] == "Inactive"
    
    # 2. Attempt to log in again - should fail
    r_login_fail = client.post("/api/auth/login", json={"email": "active-user@example.com", "password": "Pass@123"})
    assert r_login_fail.status_code == 401
    
    # 3. Attempt to query API with previous token - should be forbidden/denied
    r_api_call = client.get("/api/team/members", headers=active_headers)
    assert r_api_call.status_code == 403
    assert "Your account is inactive" in r_api_call.json()["detail"]

    # 4. Prevent self-disabling
    super_admin_id = db_store.db_get_user_by_email("superadmin@aarmarks.com")["id"]
    r_self_toggle = client.post(f"/api/team/members/{super_admin_id}/toggle-status", headers=super_admin_headers)
    assert r_self_toggle.status_code == 400
    assert "You cannot disable or toggle your own account status." in r_self_toggle.json()["detail"]
