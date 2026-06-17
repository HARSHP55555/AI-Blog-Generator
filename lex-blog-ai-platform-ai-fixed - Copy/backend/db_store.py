import json
import os
from typing import List, Dict

DB_DIR = os.path.dirname(os.path.abspath(__file__))

BLOGS_FILE = os.path.join(DB_DIR, "blogs.json")
MEDIA_FILE = os.path.join(DB_DIR, "media.json")
PLANNER_FILE = os.path.join(DB_DIR, "planner.json")
SETTINGS_FILE = os.path.join(DB_DIR, "settings.json")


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


# --- Blogs Database ---
def get_blogs() -> List[Dict]:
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
    return _read_json(BLOGS_FILE, default)


def save_blog(blog: Dict) -> Dict:
    blogs = get_blogs()
    # Check if duplicate
    for b in blogs:
        if b.get("id") == blog.get("id"):
            return b
    blogs.insert(0, blog)
    _write_json(BLOGS_FILE, blogs)
    
    # Increment settings generated blogs
    settings = get_settings()
    settings["blogs_generated"] = settings.get("blogs_generated", 0) + 1
    _write_json(SETTINGS_FILE, settings)
    return blog


def delete_blog(blog_id: str) -> bool:
    blogs = get_blogs()
    initial_len = len(blogs)
    blogs = [b for b in blogs if b.get("id") != blog_id]
    _write_json(BLOGS_FILE, blogs)
    return len(blogs) < initial_len


# --- Media Database ---
def get_media() -> List[Dict]:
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
    media = get_media()
    media.insert(0, item)
    _write_json(MEDIA_FILE, media)
    return item


# --- Planner Database ---
def get_planner_events() -> List[Dict]:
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
        "seo_health": 92
    }
    return _read_json(SETTINGS_FILE, default)


def update_credits(amount: int):
    settings = get_settings()
    settings["available_credits"] = max(0, settings.get("available_credits", 0) - amount)
    _write_json(SETTINGS_FILE, settings)
