from __future__ import annotations
from typing import List, Dict, Optional
from pydantic import BaseModel, Field

class BlogRequest(BaseModel):
    topic: str
    keywords: List[str] = Field(default_factory=list)
    target_audience: str = "general readers"
    tone: str = "professional"
    jurisdiction: str = "India"
    word_count: int = 750
    author_name: str = ""
    author_website: str = ""

class GeminiAnalyzeRequest(BaseModel):
    content: str

class SaveBlogRequest(BaseModel):
    id: str
    title: str
    topic: str
    createdAt: str
    wordCount: int
    seoScore: int
    status: str
    content: str | None = None
    user_id: str | None = None
    creation_params: dict | None = None
    author_id: str | None = None
    author_name: str | None = None
    role: str | None = None
    company: str | None = None

class RegisterRequest(BaseModel):
    first_name: str
    last_name: str
    email: str
    password: str
    company: str = ""
    role: str = "USER"

class LoginRequest(BaseModel):
    email: str
    password: str

class ProfileSettingsRequest(BaseModel):
    first_name: str
    last_name: str
    email: str
    active_plan: str = "Pro Marketer Plan"
    monthly_quota: int = 200000

class GithubSettingsRequest(BaseModel):
    github_token: str
    github_repo: str
    github_branch: str = "main"
    github_path: str = "content/posts/"

class PublishBlogRequest(BaseModel):
    content: str
    title: str
    slug: str
    tags: List[str] = Field(default_factory=list)
    date: str

class PlannerEventRequest(BaseModel):
    id: str
    title: str
    date: str
    time: str
    type: str

class AssistantRequest(BaseModel):
    content: str
    action: str

