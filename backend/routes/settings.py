from fastapi import APIRouter
import db_store
from schemas import ProfileSettingsRequest, GithubSettingsRequest

router = APIRouter(prefix="/api/settings", tags=["settings"])

@router.get("/profile")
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


@router.post("/profile")
async def save_profile_settings(req: ProfileSettingsRequest):
    settings = db_store.get_settings()
    settings.update(req.model_dump())
    db_store.update_settings(settings)
    return {"status": "success", "message": "Profile settings saved successfully"}


@router.get("/github")
async def get_github_settings():
    settings = db_store.get_settings()
    return {
        "status": "success",
        "github_token": settings.get("github_token", ""),
        "github_repo": settings.get("github_repo", ""),
        "github_branch": settings.get("github_branch", "main"),
        "github_path": settings.get("github_path", "content/posts/")
    }


@router.post("/github")
async def save_github_settings(req: GithubSettingsRequest):
    settings = db_store.get_settings()
    settings.update(req.model_dump())
    db_store.update_settings(settings)
    return {"status": "success", "message": "GitHub settings saved successfully"}
