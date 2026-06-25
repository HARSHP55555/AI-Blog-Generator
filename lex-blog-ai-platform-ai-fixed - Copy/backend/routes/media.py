from __future__ import annotations

import logging
import os
import urllib.parse
from datetime import date

from fastapi import APIRouter, HTTPException, Query
import db_store
from schemas import PlannerEventRequest

logger = logging.getLogger(__name__)

router = APIRouter(tags=["media"])

@router.get("/api/image/generate")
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


@router.get("/api/planner/events")
async def api_get_planner_events():
    return {"status": "success", "events": db_store.get_planner_events()}


@router.post("/api/planner/events")
async def api_add_planner_event(request: PlannerEventRequest):
    saved = db_store.add_planner_event(request.model_dump())
    return {"status": "success", "event": saved}


@router.get("/api/media")
async def api_get_media():
    return {"status": "success", "media": db_store.get_media()}
