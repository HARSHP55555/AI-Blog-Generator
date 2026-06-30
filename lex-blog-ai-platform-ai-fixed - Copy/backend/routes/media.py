from __future__ import annotations

import logging
import os
import urllib.parse
from datetime import date

from fastapi import APIRouter, HTTPException, Query
import db_store
from schemas import PlannerEventRequest
from crew_workflow import detect_industry_group

logger = logging.getLogger(__name__)

router = APIRouter(tags=["media"])

INDUSTRY_IMAGE_TEMPLATES = {
    "agriculture": "farmer inspecting crops with tablet, green crop field, agricultural drone, GPS tractor, precision farming, IoT soil sensors",
    "food": "chef in professional kitchen, fresh ingredients, food safety inspection, packaging line, restaurant service",
    "hospitality_travel": "hotel lobby, travel guest experience, resort reception, airline service, tourism planning",
    "logistics": "warehouse automation, delivery trucks, shipping containers, supply chain dashboard, last-mile delivery",
    "retail_ecommerce": "modern retail store, ecommerce dashboard, customer shopping experience, inventory shelves, product packaging",
    "fashion_lifestyle": "fashion studio, clothing rack, designer workspace, beauty product setup, premium lifestyle photography",
    "technology": "software developer workspace, cloud dashboard, server room, cybersecurity monitoring, data analytics screen",
    "finance": "financial analyst, stock market dashboard, banking office, fintech app interface, risk analysis charts",
    "real_estate_construction": "modern building, architect reviewing blueprint, construction site, smart building dashboard, property workspace",
    "energy_environment": "solar panels, wind turbines, renewable energy control room, sustainability dashboard, green landscape",
    "healthcare": "doctor reviewing medical AI dashboard, hospital room, patient care, medical imaging monitor, clinical equipment",
    "education": "students in modern classroom, teacher using digital board, online learning dashboard, books and laptop",
    "media_marketing": "marketing team reviewing analytics, content calendar, social media dashboard, creative campaign workspace",
    "business_services": "professional team meeting, business intelligence dashboard, consulting presentation, office collaboration",
    "legal_government": "law office, legal documents, compliance review, public service desk, professional consultation",
    "manufacturing": "factory production line, robotic arms, quality inspection, industrial automation, safety helmet engineer",
    "consumer_services": "technician assisting customer, home service tools, cleaning service setup, repair and maintenance work",
    "nonprofit_social": "volunteers working together, community outreach, donation support, social impact project",
    "sports_entertainment": "sports training facility, live event stage, audience engagement, athlete performance analytics",
    "creative": "designer workspace, digital art tablet, photography studio, visual storytelling board, creative tools",
    "outsourcing_support": "customer support center, headset agents, ticket dashboard, call center operations, service desk",
    "research_science": "scientist in laboratory, microscope, research data screen, scientific equipment, lab workflow",
    "default": "professional business workspace, team collaboration, modern office, digital dashboard, clean commercial environment",
}

@router.get("/api/image/generate")
async def generate_blog_image(
    topic: str | None = Query(None),
    prompt: str | None = Query(None),
    industry: str | None = Query(None),
):
    try:
        clean_prompt = (prompt or topic or "").strip()

        if not clean_prompt:
            raise HTTPException(status_code=400, detail="Prompt or topic is required")

        group = detect_industry_group(
            industry=industry or "",
            topic=clean_prompt,
            keywords=[],
        )

        industry_objects = INDUSTRY_IMAGE_TEMPLATES.get(
            group,
            INDUSTRY_IMAGE_TEMPLATES["default"],
        )

        full_prompt = (
            f"Professional blog cover image about {clean_prompt}, "
            f"featuring {industry_objects}, "
            "ultra realistic editorial photography, DSLR photo, "
            "cinematic lighting, natural colors, clean composition, "
            "professional commercial photography, high detail, "
            "realistic people and environment, shallow depth of field, "
            "premium magazine-style blog hero image, "
            "no text, no letters, no logo, no watermark, "
            "no illustration, no cartoon, no CGI, no distorted objects, "
            "16:9 aspect ratio"
        )

        encoded_prompt = urllib.parse.quote(full_prompt)

        image_url = (
            f"https://image.pollinations.ai/prompt/{encoded_prompt}"
            "?width=1280&height=720&nologo=true&enhance=true"
        )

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
            "industry_group": group,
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
