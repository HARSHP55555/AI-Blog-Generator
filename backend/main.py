from __future__ import annotations

import sys
import os
# Ensure the backend directory is in the Python path and load env variables
backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.append(backend_dir)

from dotenv import load_dotenv
load_dotenv(dotenv_path=os.path.join(backend_dir, ".env"))

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes import auth, blogs, dashboard, media, settings, gemini, teams



logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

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

# Register Modulated Routers
app.include_router(auth.router)
app.include_router(blogs.router)
app.include_router(dashboard.router)
app.include_router(media.router)
app.include_router(settings.router)
app.include_router(gemini.router)
app.include_router(teams.router)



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


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
