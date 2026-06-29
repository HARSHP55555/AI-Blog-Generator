import json
import os
import hashlib
from datetime import datetime
from typing import List, Dict
from dotenv import load_dotenv
# pyrefly: ignore [missing-import]
from pymongo import MongoClient

# Connected to MongoDB Atlas
# Ensure environment variables are loaded (especially if imported before main.py loads them)
env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
load_dotenv(dotenv_path=env_path)

DB_DIR = os.path.dirname(os.path.abspath(__file__))

BLOGS_FILE = os.path.join(DB_DIR, "blogs.json")
MEDIA_FILE = os.path.join(DB_DIR, "media.json")
PLANNER_FILE = os.path.join(DB_DIR, "planner.json")
SETTINGS_FILE = os.path.join(DB_DIR, "settings.json")
SUPER_ADMINS_FILE = os.path.join(DB_DIR, "super_admins.json")
ADMINS_FILE = os.path.join(DB_DIR, "admins.json")
USERS_FILE = os.path.join(DB_DIR, "super_admin.json")
LOGIN_HISTORY_FILE = os.path.join(DB_DIR, "login_history.json")


def _read_json(file_path: str, default_val) -> dict | list:
    if not os.path.exists(file_path):
        return default_val
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default_val


def _write_json(file_path: str, data):
    try:
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Error writing to {file_path}: {e}")


# --- MongoDB Connection ---
MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "lex_blog_ai")

db_client = None
db = None

if MONGODB_URI and not MONGODB_URI.startswith("your_"):
    try:
        # We set a 3-second timeout for server selection so startup does not block
        db_client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=3000, tlsAllowInvalidCertificates=True)
        db = db_client[MONGODB_DB_NAME]
        # Ping check
        db_client.admin.command("ping")
        print("Successfully connected to MongoDB Atlas!")
        try:
            db.super_admins.create_index("email", unique=True)
            db.admins.create_index("email", unique=True)
            db.super_admin.create_index("email", unique=True)
            print("Successfully verified email unique indexes on super_admins, admins, and super_admin collections.")
        except Exception as ie:
            print(f"Warning: Could not create unique indexes on user collections: {ie}")
    except Exception as e:
        print(f"Warning: Failed to connect to MongoDB Atlas. Falling back to local files. Error: {e}")
        db_client = None
        db = None
else:
    print("No valid MONGODB_URI provided in environment. Falling back to local files.")


# --- Automated Migration ---
def _migrate_local_to_mongodb():
    if db is None:
        return
    try:
        # Migrate Settings
        if db.settings.count_documents({}) == 0:
            local_settings = _read_json(SETTINGS_FILE, None)
            if local_settings and isinstance(local_settings, dict):
                local_settings["id"] = "global"
                db.settings.insert_one(local_settings)
                print("Migrated existing settings to MongoDB Atlas.")

        # Migrate Blogs
        if db.blogs.count_documents({}) == 0:
            local_blogs = _read_json(BLOGS_FILE, None)
            if local_blogs and isinstance(local_blogs, list):
                db.blogs.insert_many(local_blogs)
                print(f"Migrated {len(local_blogs)} blogs to MongoDB Atlas.")

        # Migrate Media
        if db.media.count_documents({}) == 0:
            local_media = _read_json(MEDIA_FILE, None)
            if local_media and isinstance(local_media, list):
                db.media.insert_many(local_media)
                print(f"Migrated {len(local_media)} media items to MongoDB Atlas.")

        # Migrate Planner Events
        if db.planner.count_documents({}) == 0:
            local_planner = _read_json(PLANNER_FILE, None)
            if local_planner and isinstance(local_planner, list):
                db.planner.insert_many(local_planner)
                print(f"Migrated {len(local_planner)} planner events to MongoDB Atlas.")
    except Exception as e:
        print(f"Failed to migrate local data: {e}")


# Run migration if database is available
_migrate_local_to_mongodb()

def _seed_super_admin():
    """Seeds the initial Super Admin account if none exists in the database/local super_admin file."""
    import auth_utils
    import uuid
    email = "superadmin@aarmarks.com"
    
    super_admin_exists = False
    if db is not None:
        try:
            super_admin_exists = db.super_admin.count_documents({"role": "SUPER_ADMIN"}) > 0
        except Exception as e:
            print(f"Error checking SUPER_ADMIN count in MongoDB: {e}")
            
    if not super_admin_exists:
        # Check local file for SUPER_ADMIN
        local_users = _read_json(USERS_FILE, [])
        super_admin_exists = any(u.get("role") == "SUPER_ADMIN" for u in local_users)

    if not super_admin_exists:
        super_admin = {
            "id": str(uuid.uuid4()),
            "first_name": "Super",
            "last_name": "Admin",
            "designation": "System Architect",
            "email": email.strip().lower(),
            "phone": "+1234567890",
            "password_hash": auth_utils.hash_password("Admin@123"),
            "role": "SUPER_ADMIN",
            "status": "Active",
            "created_by": "system",
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat()
        }
        
        if db is not None:
            try:
                db.super_admin.insert_one(super_admin)
                print("Successfully seeded Super Admin account into MongoDB Atlas!")
                return
            except Exception as e:
                print(f"Failed to seed Super Admin to MongoDB: {e}")
                
        # Local fallback seeding
        local_users = _read_json(USERS_FILE, [])
        # Ensure we don't end up with duplicate email for local file either
        local_users = [u for u in local_users if u.get("email") != email]
        local_users.append(super_admin)
        _write_json(USERS_FILE, local_users)
        print("Successfully seeded Super Admin account into local super_admin.json file!")

# Seed Super Admin
_seed_super_admin()



# --- Blogs Database ---
def get_blogs(user_id: str | None = None) -> List[Dict]:
    if db is not None:
        try:
            query = {}
            if user_id:
                query["user_id"] = user_id
            # Sort by createdAt descending, then id descending (newest first)
            return list(db.blogs.find(query, {"_id": 0}).sort([("createdAt", -1), ("id", -1)]))
        except Exception as e:
            print(f"Error fetching blogs from MongoDB: {e}. Falling back to local files.")

    default = [
        {
            "id": "mock-1",
            "title": "10 Micro-SaaS Ideas for 2026",
            "topic": "SaaS Business",
            "createdAt": "2026-06-12",
            "wordCount": 2450,
            "seoScore": 98,
            "status": "Published"
        },
        {
            "id": "mock-2",
            "title": "How to scale React Native apps in 2026",
            "topic": "Mobile Engineering",
            "createdAt": "2026-06-14",
            "wordCount": 1820,
            "seoScore": 94,
            "status": "Scheduled"
        },
        {
            "id": "mock-3",
            "title": "AI in Modern Marketing: Complete Guide",
            "topic": "AI Content",
            "createdAt": "2026-06-15",
            "wordCount": 3100,
            "seoScore": 88,
            "status": "Draft"
        },
        {
            "id": "mock-4",
            "title": "Introduction to Next.js 16 Server Components",
            "topic": "Web Development",
            "createdAt": "2026-06-16",
            "wordCount": 1500,
            "seoScore": 96,
            "status": "Published"
        },
        {
            "id": "mock-5",
            "title": "Top 7 SEO Strategies for SaaS Platforms",
            "topic": "SEO Strategy",
            "createdAt": "2026-06-17",
            "wordCount": 2100,
            "seoScore": 92,
            "status": "Draft"
        }
    ]
    blogs = _read_json(BLOGS_FILE, default)
    if user_id:
        blogs = [b for b in blogs if b.get("user_id") == user_id]
    return blogs


def save_blog(blog: Dict) -> Dict:
    # Increment settings generated blogs count
    settings = get_settings()
    settings["blogs_generated"] = settings.get("blogs_generated", 0) + 1
    update_settings(settings)

    if db is not None:
        try:
            db.blogs.update_one({"id": blog.get("id")}, {"$set": blog}, upsert=True)
            return blog
        except Exception as e:
            print(f"Error saving blog to MongoDB: {e}. Falling back to local files.")

    blogs = get_blogs()
    for i, b in enumerate(blogs):
        if b.get("id") == blog.get("id"):
            blogs[i] = blog
            _write_json(BLOGS_FILE, blogs)
            return blog
    blogs.insert(0, blog)
    _write_json(BLOGS_FILE, blogs)
    return blog


def delete_blog(blog_id: str) -> bool:
    if db is not None:
        try:
            result = db.blogs.delete_one({"id": blog_id})
            return result.deleted_count > 0
        except Exception as e:
            print(f"Error deleting blog from MongoDB: {e}. Falling back to local files.")

    blogs = get_blogs()
    initial_len = len(blogs)
    blogs = [b for b in blogs if b.get("id") != blog_id]
    _write_json(BLOGS_FILE, blogs)
    return len(blogs) < initial_len


# --- Media Database ---
def get_media() -> List[Dict]:
    if db is not None:
        try:
            return list(db.media.find({}, {"_id": 0}).sort([("createdAt", -1), ("id", -1)]))
        except Exception as e:
            print(f"Error fetching media from MongoDB: {e}. Falling back to local files.")

    default = [
        {
            "id": "m1",
            "topic": "SaaS Trends",
            "image_url": "https://image.pollinations.ai/prompt/Modern%20minimalist%20SaaS%20isometric%20office%20graphic%20art?width=1280&height=720&nologo=true",
            "createdAt": "2026-06-15"
        },
        {
            "id": "m2",
            "topic": "React Native Mobile Performance",
            "image_url": "https://image.pollinations.ai/prompt/Mobile%20app%20development%20dashboard%20vector%20graphics?width=1280&height=720&nologo=true",
            "createdAt": "2026-06-16"
        },
        {
            "id": "m3",
            "topic": "AI Marketing Illustration",
            "image_url": "https://image.pollinations.ai/prompt/Robotic%20assistant%20designing%20a%20modern%20marketing%20chart?width=1280&height=720&nologo=true",
            "createdAt": "2026-06-17"
        }
    ]
    return _read_json(MEDIA_FILE, default)


def add_media(item: Dict) -> Dict:
    if db is not None:
        try:
            db.media.insert_one(item)
            item.pop("_id", None)
            return item
        except Exception as e:
            print(f"Error adding media to MongoDB: {e}. Falling back to local files.")

    media = get_media()
    media.insert(0, item)
    _write_json(MEDIA_FILE, media)
    return item


# --- Planner Database ---
def get_planner_events() -> List[Dict]:
    if db is not None:
        try:
            return list(db.planner.find({}, {"_id": 0}).sort("date", 1))
        except Exception as e:
            print(f"Error fetching planner events from MongoDB: {e}. Falling back to local files.")

    default = [
        {
            "id": "e1",
            "title": "Content Audit Refresh",
            "date": "2026-06-18",
            "time": "09:00 AM",
            "type": "audit"
        },
        {
            "id": "e2",
            "title": "Publish: scaling React Native",
            "date": "2026-06-20",
            "time": "10:30 AM",
            "type": "publish"
        },
        {
            "id": "e3",
            "title": "Drafting: Next.js 16 Guide",
            "date": "2026-06-22",
            "time": "02:00 PM",
            "type": "draft"
        },
        {
            "id": "e4",
            "title": "SEO Keyword Audit",
            "date": "2026-06-25",
            "time": "11:00 AM",
            "type": "audit"
        }
    ]
    return _read_json(PLANNER_FILE, default)


def add_planner_event(event: Dict) -> Dict:
    if db is not None:
        try:
            db.planner.insert_one(event)
            event.pop("_id", None)
            return event
        except Exception as e:
            print(f"Error adding planner event to MongoDB: {e}. Falling back to local files.")

    events = get_planner_events()
    events.append(event)
    _write_json(PLANNER_FILE, events)
    return event


# --- Settings Database ---
def get_settings() -> Dict:
    default = {
        "available_credits": 125400,
        "blogs_generated": 1248,
        "organic_traffic": "128.4K",
        "ai_spend": 842,
        "seo_health": 92,
        "first_name": "John",
        "last_name": "Doe",
        "email": "admin@asmblog.ai",
        "active_plan": "Pro Marketer Plan",
        "monthly_quota": 200000
    }

    if db is not None:
        try:
            settings = db.settings.find_one({"id": "global"}, {"_id": 0})
            if settings:
                return settings
            # Insert default if not found
            db.settings.insert_one({"id": "global", **default})
            return default
        except Exception as e:
            print(f"Error fetching settings from MongoDB: {e}. Falling back to local files.")

    return _read_json(SETTINGS_FILE, default)


def update_settings(settings: Dict) -> Dict:
    if db is not None:
        try:
            db.settings.update_one({"id": "global"}, {"$set": settings}, upsert=True)
            return settings
        except Exception as e:
            print(f"Error updating settings in MongoDB: {e}. Falling back to local files.")

    _write_json(SETTINGS_FILE, settings)
    return settings


def update_credits(amount: int):
    settings = get_settings()
    settings["available_credits"] = max(0, settings.get("available_credits", 0) - amount)
    update_settings(settings)


# --- User & Team Database Operations ---
from typing import Optional

def db_get_user_by_email(email: str) -> Optional[dict]:
    email_clean = email.strip().lower()
    if db is not None:
        try:
            return db.super_admin.find_one({"email": email_clean})
        except Exception as e:
            print(f"Error fetching user by email from MongoDB: {e}")
    # Local fallback
    local_users = _read_json(USERS_FILE, [])
    for u in local_users:
        if u.get("email") == email_clean:
            return u
    return None

def db_get_user_by_id(user_id: str) -> Optional[dict]:
    if db is not None:
        try:
            return db.super_admin.find_one({"id": user_id})
        except Exception as e:
            print(f"Error fetching user by id from MongoDB: {e}")
    # Local fallback
    local_users = _read_json(USERS_FILE, [])
    for u in local_users:
        if u.get("id") == user_id:
            return u
    return None

def db_get_team_members(search_query: str = "", role_filter: str = "All") -> List[Dict]:
    users = []
    if db is not None:
        try:
            query = {}
            if role_filter != "All":
                query["role"] = role_filter
            if search_query:
                query["$or"] = [
                    {"first_name": {"$regex": search_query, "$options": "i"}},
                    {"last_name": {"$regex": search_query, "$options": "i"}},
                    {"email": {"$regex": search_query, "$options": "i"}},
                    {"designation": {"$regex": search_query, "$options": "i"}}
                ]
            users = list(db.super_admin.find(query, {"_id": 0}))
            return users
        except Exception as e:
            print(f"Error fetching team members from MongoDB: {e}. Falling back to local files.")

    # Local fallback
    local_users = _read_json(USERS_FILE, [])
    filtered = []
    for u in local_users:
        u_copy = u.copy()
        # Remove sensitive password hash from API outputs
        u_copy.pop("password_hash", None)
        
        matches_role = (role_filter == "All" or u_copy.get("role") == role_filter)
        matches_search = True
        if search_query:
            q = search_query.lower()
            name_full = f"{u_copy.get('first_name', '')} {u_copy.get('last_name', '')}".lower()
            matches_search = (
                q in name_full or
                q in u_copy.get("email", "").lower() or
                q in u_copy.get("designation", "").lower()
            )
        if matches_role and matches_search:
            filtered.append(u_copy)
    return filtered

def db_create_team_member(member: dict) -> dict:
    if "id" not in member:
        import uuid
        member["id"] = str(uuid.uuid4())
    
    # Normalize email
    if "email" in member:
        member["email"] = member["email"].strip().lower()
    
    if db is not None:
        try:
            db.super_admin.insert_one(member)
            member.pop("_id", None)
            return member
        except Exception as e:
            from pymongo.errors import DuplicateKeyError
            if isinstance(e, DuplicateKeyError) or "duplicate key error" in str(e).lower():
                raise ValueError("A user with this email address already exists.")
            print(f"Error inserting user into MongoDB: {e}. Falling back to local files.")

    # Local fallback
    local_users = _read_json(USERS_FILE, [])
    # Enforce email uniqueness in local file fallback
    for u in local_users:
        if u.get("email") == member.get("email"):
            raise ValueError("A user with this email address already exists.")
            
    local_users.append(member)
    _write_json(USERS_FILE, local_users)
    return member

def db_update_team_member(member_id: str, update_data: dict) -> bool:
    if db is not None:
        try:
            result = db.super_admin.update_one({"id": member_id}, {"$set": update_data})
            return result.modified_count > 0 or result.matched_count > 0
        except Exception as e:
            print(f"Error updating user in MongoDB: {e}. Falling back to local files.")

    # Local fallback
    local_users = _read_json(USERS_FILE, [])
    updated = False
    for i, u in enumerate(local_users):
        if u.get("id") == member_id:
            local_users[i].update(update_data)
            updated = True
            break
    if updated:
        _write_json(USERS_FILE, local_users)
    return updated

def db_delete_team_member(member_id: str) -> bool:
    if db is not None:
        try:
            result = db.super_admin.delete_one({"id": member_id})
            return result.deleted_count > 0
        except Exception as e:
            print(f"Error deleting user from MongoDB: {e}. Falling back to local files.")

    # Local fallback
    local_users = _read_json(USERS_FILE, [])
    initial_len = len(local_users)
    local_users = [u for u in local_users if u.get("id") != member_id]
    if len(local_users) < initial_len:
        _write_json(USERS_FILE, local_users)
        return True
    return False

def db_register_user(email: str, password_raw: str, first_name: str, last_name: str) -> Optional[dict]:
    """Legacy helper for fallback or auth compatibility."""
    import auth_utils
    import uuid
    email_clean = email.strip().lower()
    existing = db_get_user_by_email(email_clean)
    if existing:
        return None
        
    user_doc = {
        "id": str(uuid.uuid4()),
        "first_name": first_name.strip(),
        "last_name": last_name.strip(),
        "designation": "Staff",
        "email": email_clean,
        "phone": "",
        "password_hash": auth_utils.hash_password(password_raw),
        "role": "USER",
        "status": "Active",
        "created_by": "self-registration",
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat()
    }
    return db_create_team_member(user_doc)

def db_login_user(email: str, password_raw: str) -> Optional[dict]:
    """Retrieves user on login if credentials are valid and account is active."""
    import auth_utils
    user = db_get_user_by_email(email)
    if not user:
        return None
        
    if not auth_utils.verify_password(password_raw, user.get("password_hash", "")):
        return None
        
    if user.get("status") != "Active":
        return None
        
    login_time = datetime.utcnow().isoformat()
    db_update_team_member(user["id"], {"last_login": login_time})
    
    # Exclude password hash before returning user metadata
    user_copy = user.copy()
    user_copy.pop("password_hash", None)
    user_copy.pop("_id", None)
    return user_copy

