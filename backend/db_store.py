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
USERS_FILE = os.path.join(DB_DIR, "users.json")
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


# --- User Authentication Helpers ---
def hash_password(password: str) -> str:
    salt = "lex_blog_ai_salt_123!"
    return hashlib.sha256((password + salt).encode('utf-8')).hexdigest()


def db_register_user(email: str, password_raw: str, first_name: str, last_name: str) -> dict | None:
    email_clean = email.strip().lower()
    
    if db is not None:
        try:
            existing = db.users.find_one({"email": email_clean})
            if existing:
                return None
            
            user_doc = {
                "email": email_clean,
                "password_hash": hash_password(password_raw),
                "first_name": first_name.strip(),
                "last_name": last_name.strip(),
                "created_at": datetime.utcnow().isoformat(),
                "last_login": None
            }
            db.users.insert_one(user_doc)
            user_doc.pop("_id", None)
            user_doc.pop("password_hash", None)
            return user_doc
        except Exception as e:
            print(f"MongoDB register failed: {e}. Falling back to local files.")

    # Local Fallback
    local_users = _read_json(USERS_FILE, [])
    if any(u.get("email") == email_clean for u in local_users):
        return None
        
    user_doc = {
        "email": email_clean,
        "password_hash": hash_password(password_raw),
        "first_name": first_name.strip(),
        "last_name": last_name.strip(),
        "created_at": datetime.utcnow().isoformat(),
        "last_login": None
    }
    local_users.append(user_doc)
    _write_json(USERS_FILE, local_users)
    
    user_copy = user_doc.copy()
    user_copy.pop("password_hash", None)
    return user_copy


def db_login_user(email: str, password_raw: str) -> dict | None:
    email_clean = email.strip().lower()
    login_time = datetime.utcnow().isoformat()
    
    if db is not None:
        try:
            user = db.users.find_one({"email": email_clean})
            if user and user["password_hash"] == hash_password(password_raw):
                db.users.update_one({"email": email_clean}, {"$set": {"last_login": login_time}})
                db.login_history.insert_one({
                    "email": email_clean,
                    "login_time": login_time
                })
                return {
                    "email": user["email"],
                    "first_name": user["first_name"],
                    "last_name": user["last_name"],
                    "last_login": login_time
                }
            return None
        except Exception as e:
            print(f"MongoDB login failed: {e}. Falling back to local files.")
            
    # Local Fallback
    local_users = _read_json(USERS_FILE, [])
    for user in local_users:
        if user.get("email") == email_clean and user.get("password_hash") == hash_password(password_raw):
            user["last_login"] = login_time
            _write_json(USERS_FILE, local_users)
            
            # Log login history locally
            local_history = _read_json(LOGIN_HISTORY_FILE, [])
            local_history.append({
                "email": email_clean,
                "login_time": login_time
            })
            _write_json(LOGIN_HISTORY_FILE, local_history)
            
            return {
                "email": user["email"],
                "first_name": user["first_name"],
                "last_name": user["last_name"],
                "last_login": login_time
            }
    return None

def db_logout_user(email: str):
    email_clean = email.strip().lower()
    logout_time = datetime.utcnow().isoformat()
    
    if db is not None:
        try:
            # Find the most recent login history record for this user without a logout time
            # and set it to now
            result = db.login_history.update_many(
                {"email": email_clean, "logout_time": {"$exists": False}}, 
                {"$set": {"logout_time": logout_time}}
            )
        except Exception as e:
            print(f"MongoDB logout failed: {e}. Falling back to local files.")
            
    # Local Fallback
    local_history = _read_json(LOGIN_HISTORY_FILE, [])
    updated = False
    for record in reversed(local_history):
        if record.get("email") == email_clean and not record.get("logout_time"):
            record["logout_time"] = logout_time
            updated = True
            break
    if updated:
        _write_json(LOGIN_HISTORY_FILE, local_history)
