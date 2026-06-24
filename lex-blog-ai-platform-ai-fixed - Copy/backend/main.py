from __future__ import annotations

import json
import logging
import os
import urllib.parse
import base64
import aiohttp
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from crew_workflow import BlogRequest as WorkflowBlogRequest
from crew_workflow import run_blog_workflow, groq_client
from api_clients import GeminiClient
import db_store

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

import time
from datetime import date

def save_generated_blog_backend(blog_request: WorkflowBlogRequest, result_payload: dict):
    try:
        final_blog = result_payload.get("final_blog", "")
        words = len(final_blog.split()) if final_blog else 0
        
        seo_score = 85
        metadata = result_payload.get("metadata", {})
        if isinstance(metadata, dict):
            seo = metadata.get("seo", {})
            if isinstance(seo, dict):
                seo_score = seo.get("seo_score", 85)
                
        title = blog_request.topic.strip()
        if "\n" in title:
            title = title.split("\n")[0]
            
        blog_item = {
            "id": f"blog-{int(time.time() * 1000)}",
            "title": title,
            "topic": blog_request.jurisdiction or "General Content",
            "createdAt": date.today().isoformat(),
            "wordCount": words,
            "seoScore": seo_score,
            "status": "Published",
            "content": final_blog
        }
        
        db_store.save_blog(blog_item)
        logger.info(f"Automatically saved generated blog '{title}' to MongoDB Atlas.")
    except Exception as e:
        logger.exception(f"Failed to auto-save generated blog: {e}")

app = FastAPI(title="ASMBlog AI Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.23:3000",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BlogRequest(BaseModel):
    topic: str
    keywords: List[str] = Field(default_factory=list)
    target_audience: str = "general readers"
    tone: str = "professional"
    jurisdiction: str = "India"
    word_count: int = 750
    author_name: str = ""
    author_website: str = ""


@app.get("/")
async def root():
    return {"message": "ASMBlog AI Backend Running", "docs": "/docs"}


@app.get("/health")
async def health_check():
    groq_key = os.getenv("GROQ_API_KEY", "")
    return {
        "status": "ok",
        "service": "ASMBlog AI Backend",
        "groq_configured": bool(groq_key) and not groq_key.startswith("your_"),
    }


@app.get("/api/gemini/test")
async def test_gemini():
    client = GeminiClient()
    result = await client.analyze_content("This is a test blog about AI in healthcare.")
    return result


class GeminiAnalyzeRequest(BaseModel):
    content: str


@app.post("/api/gemini/analyze")
async def analyze_with_gemini(request: GeminiAnalyzeRequest):
    client = GeminiClient()
    result = await client.analyze_content(request.content)
    return result


@app.websocket("/ws/blog-workflow")
async def websocket_blog_workflow(websocket: WebSocket):
    await websocket.accept()
    try:
        data = await websocket.receive_text()
        request_data = json.loads(data)
        blog_request = WorkflowBlogRequest(**request_data)
        async for step_result in run_blog_workflow(blog_request):
            if step_result.get("type") == "complete":
                save_generated_blog_backend(blog_request, step_result)
            await websocket.send_json(step_result)
    except Exception as exc:
        logger.exception("WebSocket workflow error")
        try:
            await websocket.send_json({"type": "error", "message": str(exc)})
        except Exception:
            pass
    finally:
        await websocket.close()


@app.post("/api/blog/generate")
async def generate_blog(request: BlogRequest):
    try:
        workflow_request = WorkflowBlogRequest(**request.model_dump())
        results = []
        final_payload = None

        async for step_result in run_blog_workflow(workflow_request):
            results.append(step_result)
            if step_result.get("type") == "complete":
                final_payload = step_result
                save_generated_blog_backend(workflow_request, final_payload)

        return {"status": "success", "steps": results, "result": final_payload}
    except Exception as exc:
        logger.exception("HTTP workflow error")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/generate-blog")
async def generate_blog_short(request: BlogRequest):
    return await generate_blog(request)


@app.get("/api/image/generate")
async def generate_blog_image(
    topic: str | None = Query(None),
    prompt: str | None = Query(None)
):
    try:
        clean_prompt = (prompt or topic or "").strip()
        if not clean_prompt:
            raise HTTPException(status_code=400, detail="Prompt or topic is required")

        if prompt:
            full_prompt = f"{clean_prompt}, modern editorial illustration, cinematic lighting, 16:9 aspect ratio"
        else:
            full_prompt = (
                f"Professional blog cover image about {clean_prompt}, "
                "modern editorial illustration, premium SaaS blog header style, "
                "cinematic lighting, clean composition, no text, no watermark, "
                "high quality, 16:9 aspect ratio"
            )

        encoded_prompt = urllib.parse.quote(full_prompt)
        image_url = (
            f"https://image.pollinations.ai/prompt/{encoded_prompt}"
            "?width=1280&height=720&nologo=true"
        )

        # Log Cover Image to Media Library Database
        db_store.add_media({
            "id": f"img-{os.urandom(4).hex()}",
            "topic": clean_prompt[:40],
            "image_url": image_url,
            "createdAt": date.today().isoformat()
        })

        return {
            "status": "success",
            "topic": clean_prompt[:40],
            "prompt": full_prompt,
            "image_url": image_url,
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Image generation error")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


# --- New Connected API Endpoints ---

@app.get("/api/dashboard/stats")
async def get_dashboard_stats():
    from datetime import datetime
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


@app.post("/api/dashboard/refill")
async def refill_credits():
    settings = db_store.get_settings()
    settings["available_credits"] = settings.get("available_credits", 125400) + 50000
    db_store.update_settings(settings)
    return {"status": "success", "message": "Refilled 50,000 credits", "available_credits": settings["available_credits"]}


@app.get("/api/blogs")
async def api_get_blogs():
    return {"status": "success", "blogs": db_store.get_blogs()}


class SaveBlogRequest(BaseModel):
    id: str
    title: str
    topic: str
    createdAt: str
    wordCount: int
    seoScore: int
    status: str
    content: str | None = None


@app.post("/api/blogs")
async def api_save_blog(request: SaveBlogRequest):
    saved = db_store.save_blog(request.model_dump())
    return {"status": "success", "blog": saved}


@app.delete("/api/blogs/{blog_id}")
async def api_delete_blog(blog_id: str):
    success = db_store.delete_blog(blog_id)
    if not success:
        raise HTTPException(status_code=404, detail="Blog not found")
    return {"status": "success", "message": "Blog deleted successfully"}


@app.get("/api/keywords/research")
async def api_keyword_research(query: str = Query(..., min_length=1)):
    clean_query = query.strip()
    try:
        # Prompt Groq to generate exactly 50 keywords in JSON format
        prompt = f"""
        Generate exactly 50 related SEO keywords for: "{clean_query}".
        Provide search volume (e.g. "12K", "3.2K", "950") and difficulty (KD) as an integer out of 100.
        Format response as JSON array of objects with keys: "keyword", "volume", "kd" only. Do not include markdown formatting or extra text outside the JSON array.
        """
        response_text = await groq_client.generate_content(prompt, system="You are an SEO keyword research tool. Return JSON array only.")
        
        # Clean response text from backticks if LLM wraps it in ```json ... ```
        if "```" in response_text:
            response_parts = response_text.split("```")
            response_text = response_parts[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        keywords = json.loads(response_text.strip())
        if not isinstance(keywords, list) or len(keywords) < 5:
            raise ValueError("Too few keywords generated")
        return {"status": "success", "keywords": keywords}
    except Exception as e:
        logger.exception("Keyword research error, using fallback mock")
        # Fallback if Groq call fails or doesn't parse: Programmatically generate 50 keywords
        import random
        suffixes = [
            "guide", "tips", "best practices", "tutorial", "strategies", "for beginners", "advanced",
            "in 2026", "software", "tools", "platform", "checklist", "examples", "case study",
            "comparison", "alternatives", "services", "agency", "consulting", "trends", "predictions",
            "for startups", "for enterprise", "cost", "pricing", "roi", "compliance", "security",
            "definition", "benefits", "advantages", "disadvantages", "how to scale", "optimization",
            "automation", "analytics", "dashboard", "api", "integration", "framework", "architecture",
            "implementation", "pitfalls to avoid", "mistakes", "roadmap", "hiring", "outsourcing",
            "development", "design", "workflow"
        ]
        fallback = []
        for idx, suff in enumerate(suffixes[:50]):
            vol_val = random.randint(1, 15)
            kd_val = random.randint(15, 85)
            fallback.append({
                "keyword": f"{clean_query} {suff}",
                "volume": f"{vol_val}.{random.randint(0,9)}K" if vol_val > 1 else f"{random.randint(200, 950)}",
                "kd": kd_val
            })
        return {"status": "success", "keywords": fallback}


@app.get("/api/planner/events")
async def api_get_planner_events():
    return {"status": "success", "events": db_store.get_planner_events()}


class PlannerEventRequest(BaseModel):
    id: str
    title: str
    date: str
    time: str
    type: str


@app.post("/api/planner/events")
async def api_add_planner_event(request: PlannerEventRequest):
    saved = db_store.add_planner_event(request.model_dump())
    return {"status": "success", "event": saved}


@app.get("/api/media")
async def api_get_media():
    return {"status": "success", "media": db_store.get_media()}


@app.get("/api/templates")
async def api_get_templates():
    templates = [
        {
            "id": "t-guide",
            "name": "Complete Guide",
            "description": "Comprehensive guide focusing on a key topic, detailing best practices and insights.",
            "word_count": 850,
            "tone": "professional"
        },
        {
            "id": "t-alert",
            "name": "News & Trends Alert",
            "description": "A quick summary of a new industry trend or news item with key details.",
            "word_count": 650,
            "tone": "formal"
        },
        {
            "id": "t-brief",
            "name": "How-To Explainer",
            "description": "Deep analysis of a process, explaining how to do something step-by-step.",
            "word_count": 750,
            "tone": "professional"
        },
        {
            "id": "t-faq",
            "name": "FAQ Guide",
            "description": "Simple question-answer format clarifying common questions for readers.",
            "word_count": 650,
            "tone": "conversational"
        },
        {
            "id": "t-review",
            "name": "Product Review",
            "description": "An objective evaluation of a product/service, weighing pros and cons.",
            "word_count": 750,
            "tone": "conversational"
        },
        {
            "id": "t-listicle",
            "name": "Listicle Article",
            "description": "Curated list article outlining top resources, tools, or tips (e.g. Top 10 SaaS Tools).",
            "word_count": 850,
            "tone": "simple"
        }
    ]
    return {"status": "success", "templates": templates}


# --- User Profile Settings Endpoints ---

@app.get("/api/settings/profile")
async def get_profile_settings():
    settings = db_store.get_settings()
    return {
        "status": "success",
        "first_name": settings.get("first_name", "John"),
        "last_name": settings.get("last_name", "Doe"),
        "email": settings.get("email", "admin@asmblog.ai"),
        "active_plan": settings.get("active_plan", "Pro Marketer Plan"),
        "monthly_quota": settings.get("monthly_quota", 200000),
        "available_credits": settings.get("available_credits", 125400)
    }

class ProfileSettingsRequest(BaseModel):
    first_name: str
    last_name: str
    email: str
    active_plan: str = "Pro Marketer Plan"
    monthly_quota: int = 200000

@app.post("/api/settings/profile")
async def save_profile_settings(req: ProfileSettingsRequest):
    settings = db_store.get_settings()
    settings.update(req.model_dump())
    db_store.update_settings(settings)
    return {"status": "success", "message": "Profile settings saved successfully"}


# --- GitHub Integration Endpoints ---

@app.get("/api/settings/github")
async def get_github_settings():
    settings = db_store.get_settings()
    return {
        "status": "success",
        "github_token": settings.get("github_token", ""),
        "github_repo": settings.get("github_repo", ""),
        "github_branch": settings.get("github_branch", "main"),
        "github_path": settings.get("github_path", "content/posts/")
    }

class GithubSettingsRequest(BaseModel):
    github_token: str
    github_repo: str
    github_branch: str = "main"
    github_path: str = "content/posts/"

@app.post("/api/settings/github")
async def save_github_settings(req: GithubSettingsRequest):
    settings = db_store.get_settings()
    settings.update(req.model_dump())
    db_store.update_settings(settings)
    return {"status": "success", "message": "GitHub settings saved successfully"}

class PublishBlogRequest(BaseModel):
    content: str
    title: str
    slug: str
    tags: List[str] = Field(default_factory=list)
    date: str

@app.post("/api/blogs/publish/github")
async def publish_to_github(payload: PublishBlogRequest):
    settings = db_store.get_settings()
    token = settings.get("github_token")
    repo = settings.get("github_repo")
    branch = settings.get("github_branch", "main")
    folder_path = settings.get("github_path", "content/posts/")
    
    if not token or not repo or token.startswith("your_"):
        raise HTTPException(
            status_code=400,
            detail="GitHub Integration is not configured. Please enter a valid PAT and Repository in the Integrations tab."
        )
    
    # Format markdown file with Jekyll/Hugo-compliant front matter
    tags_formatted = json.dumps(payload.tags)
    front_matter_content = f"""---
title: "{payload.title}"
date: {payload.date}
draft: false
tags: {tags_formatted}
---

{payload.content}
"""
    
    # Target file path inside repository
    clean_folder = folder_path.strip("/")
    file_path = f"{clean_folder}/{payload.slug}.md" if clean_folder else f"{payload.slug}.md"
    url = f"https://api.github.com/repos/{repo}/contents/{file_path}"
    
    headers = {
        "Authorization": f"token {token}",
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "ASMBlog-AI-Platform"
    }
    
    async with aiohttp.ClientSession() as session:
        # Check if file already exists in repo to obtain its SHA (for update commits)
        sha = None
        async with session.get(url, headers=headers) as resp:
            if resp.status == 200:
                file_info = await resp.json()
                sha = file_info.get("sha")
        
        # Base64 encode the content
        content_bytes = front_matter_content.encode("utf-8")
        base64_content = base64.b64encode(content_bytes).decode("utf-8")
        
        commit_payload = {
            "message": f"feat: publish blog post \"{payload.title}\" via ASMBlog AI",
            "content": base64_content,
            "branch": branch
        }
        if sha:
            commit_payload["sha"] = sha
            
        async with session.put(url, json=commit_payload, headers=headers) as put_resp:
            text_resp = await put_resp.text()
            if put_resp.status in (200, 201):
                return {
                    "status": "success",
                    "message": f"Successfully published to GitHub repo '{repo}'!",
                    "file_path": file_path,
                    "url": f"https://github.com/{repo}/blob/{branch}/{file_path}"
                }
            else:
                raise HTTPException(
                    status_code=put_resp.status,
                    detail=f"GitHub API error ({put_resp.status}): {text_resp}"
                )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
