from fastapi import APIRouter
import time
from datetime import datetime
import db_store

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/stats")
async def get_dashboard_stats():
    settings = db_store.get_settings()
    blogs = db_store.get_blogs()
    media_items = db_store.get_media()
    
    avg_seo = 0
    if blogs:
        avg_seo = sum(b.get("seoScore", 85) for b in blogs) // len(blogs)
    
    recent_activity = []
    current_time = time.time()
    
    # 1. Process Blogs into Activities
    for b in blogs:
        title = b.get("title", "Untitled")
        created_at = b.get("createdAt", "")
        blog_id = b.get("id", "")
        ts = 0
        if blog_id.startswith("blog-"):
            try:
                ts = int(blog_id.replace("blog-", "")) / 1000.0
            except ValueError:
                pass
        if not ts and created_at:
            try:
                ts = datetime.strptime(created_at, "%Y-%m-%d").timestamp()
            except Exception:
                pass
        
        status = b.get("status", "Draft")
        action_text = f"Blog Generated: \"{title}\""
        if status == "Scheduled":
            action_text = f"Blog Scheduled: \"{title}\""
        
        # Friendly human-readable time format
        time_str = created_at
        if ts > 0:
            diff = current_time - ts
            if diff < 0:
                diff = 0
            if diff < 60:
                time_str = "Just now"
            elif diff < 3600:
                time_str = f"{int(diff // 60)} mins ago"
            elif diff < 86400:
                time_str = f"{int(diff // 3600)} hours ago"
            elif diff < 86400 * 2:
                time_str = "Yesterday"
            else:
                time_str = created_at
                
        recent_activity.append({
            "id": f"act-{blog_id}",
            "type": "generate",
            "text": action_text,
            "time": time_str,
            "timestamp": ts
        })
        
    # 2. Process Media into Activities
    for m in media_items:
        topic = m.get("topic", "Untitled Image")
        created_at = m.get("createdAt", "")
        media_id = m.get("id", "")
        ts = 0
        if created_at:
            try:
                ts = datetime.strptime(created_at, "%Y-%m-%d").timestamp()
            except Exception:
                pass
        
        time_str = created_at
        if ts > 0:
            diff = current_time - ts
            if diff < 0:
                diff = 0
            if diff < 60:
                time_str = "Just now"
            elif diff < 3600:
                time_str = f"{int(diff // 60)} mins ago"
            elif diff < 86400:
                time_str = f"{int(diff // 3600)} hours ago"
            elif diff < 86400 * 2:
                time_str = "Yesterday"
            else:
                time_str = created_at
                
        recent_activity.append({
            "id": f"act-{media_id}",
            "type": "compliance" if "compliance" in topic.lower() else "outline",
            "text": f"Image Generated: \"{topic}\"",
            "time": time_str,
            "timestamp": ts
        })
        
    # Sort activities by timestamp descending (newest first)
    recent_activity.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return {
        "status": "success",
        "available_credits": settings.get("available_credits", 125400),
        "blogs_generated": len(blogs),
        "organic_traffic": settings.get("organic_traffic", "128.4K"),
        "ai_spend": settings.get("ai_spend", 842),
        "seo_health": settings.get("seo_health", 92),
        "avg_seo_score": avg_seo or 92,
        "recent_blogs_count": len(blogs),
        "recent_activity": recent_activity
    }


@router.post("/refill")
async def refill_credits():
    settings = db_store.get_settings()
    settings["available_credits"] = settings.get("available_credits", 125400) + 50000
    db_store.update_settings(settings)
    return {"status": "success", "message": "Refilled 50,000 credits", "available_credits": settings["available_credits"]}
