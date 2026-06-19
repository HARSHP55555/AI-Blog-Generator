"""AI and analysis services for ASMBlog AI.

This version intentionally avoids CrewAI/tools so the project runs cleanly on Windows.
Add your real keys in backend/.env. If no key is present, the app returns useful mock content
so you can still test the frontend.
"""

from __future__ import annotations

import os
import re
import json
import logging
from typing import Any, Dict, List, Optional

import aiohttp
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)


class GroqClient:
    """Small async Groq-compatible OpenAI Chat Completions client."""

    def __init__(self, api_key: Optional[str] = None) -> None:
        self.api_key = api_key or os.getenv("GROQ_API_KEY")
        self.base_url = "https://api.groq.com/openai/v1"
        # Current Groq model. Change from .env if needed.
        self.model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

        if not self.api_key or self.api_key.startswith("your_"):
            logger.warning("GROQ_API_KEY not configured. Backend will use mock AI output.")

    async def generate_content(
        self,
        prompt: str,
        *,
        system: str = "You are ASMBlog AI, an expert content writing assistant.",
        max_tokens: int = 1800,
        temperature: float = 0.7,
    ) -> str:
        if not self.api_key or self.api_key.startswith("your_"):
            return self._mock_response(prompt)

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            "max_tokens": max_tokens,
            "temperature": temperature,
        }

        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.base_url}/chat/completions",
                    json=payload,
                    headers=headers,
                    timeout=aiohttp.ClientTimeout(total=20),
                ) as resp:
                    text = await resp.text()
                    if resp.status >= 400:
                        logger.error("Groq API error %s: %s", resp.status, text)
                        logger.warning("Falling back to local mock model due to API error status.")
                        return self._mock_response(prompt)
                    data = json.loads(text)
                    return data["choices"][0]["message"]["content"].strip()
        except Exception as e:
            logger.error("Exception during Groq API call: %s", str(e))
            logger.warning("Falling back to local mock model due to connection or timeout error.")
            return self._mock_response(prompt)

    def _mock_response(self, prompt: str) -> str:
        topic = _extract_between(prompt, "Topic:") or "The Future of Artificial Intelligence"
        if "Generate exactly 3" in prompt:
            return (
                f"1. {topic}: What Every Reader Should Know\n"
                f"2. Understanding {topic} from a Modern Perspective\n"
                f"3. {topic}: Key Opportunities and Practical Insights"
            )
        if "Create a practical blog structure" in prompt:
            return (
                "Introduction\n"
                "1. Why this topic matters today\n"
                "2. Key trends and current state\n"
                "3. Core challenges and solutions\n"
                "4. Practical steps and recommendations\n"
                "5. Common pitfalls to avoid\n"
                "Conclusion"
            )
        return (
            f"# {topic}\n\n"
            "This is a mock blog generated because GROQ_API_KEY is not configured. "
            "Add your real key in backend/.env to generate live AI content.\n\n"
            "## Introduction\nThis article explains the topic in simple language and highlights modern trends.\n\n"
            "## Key Perspective\nThe blog discusses relevant tips, guidelines, precautions, and practical steps.\n\n"
            "## Conclusion\nReaders should use this as a helpful overview and refer to specialized resources for deeper implementation details."
        )


class GeminiClient:
    """Optional Gemini placeholder. Currently Groq is used as the main provider."""

    def __init__(self, api_key: Optional[str] = None) -> None:
        self.api_key = api_key or os.getenv("GEMINI_API_KEY")


class AnalysisService:
    """Free local SEO/readability/compliance analysis. No paid API required."""

    BANNED_PHRASES = [
        "guaranteed success",
        "guaranteed result",
        "100% success",
        "100% result",
        "contact immediately",
        "buy now",
        "lowest fees",
        "guaranteed profit",
    ]

    def seo_check(self, content: str, keywords: List[str], topic: str) -> Dict[str, Any]:
        words = re.findall(r"\b\w+\b", content.lower())
        word_count = len(words)
        primary = (keywords[0] if keywords else topic).lower().strip()
        primary_terms = re.findall(r"\b\w+\b", primary)
        keyword_hits = sum(words.count(term) for term in primary_terms) if primary_terms else 0
        density = round((keyword_hits / max(word_count, 1)) * 100, 2)

        has_headings = bool(re.search(r"^#{1,3}\s+|\n[A-Z][^\n]{5,80}\n", content))
        length_score = 30 if 600 <= word_count <= 900 else 18 if 450 <= word_count <= 1100 else 10
        keyword_score = 25 if 0.8 <= density <= 3.5 else 15 if density > 0 else 8
        structure_score = 25 if has_headings else 12
        readability_score = min(20, max(8, int(20 - average_sentence_length(content) / 3)))
        seo_score = min(100, length_score + keyword_score + structure_score + readability_score)

        return {
            "seo_score": seo_score,
            "word_count": word_count,
            "keyword_density": density,
            "meta_title": make_meta_title(topic),
            "meta_description": make_meta_description(content),
            "slug": make_slug(topic),
            "recommendations": [
                "Use the main keyword naturally in title, introduction, and headings.",
                "Avoid over-promotional claims.",
            ],
        }

    def compliance_check(self, content: str) -> Dict[str, Any]:
        lower = content.lower()
        violations = [phrase for phrase in self.BANNED_PHRASES if phrase in lower]
        return {
            "status": "passed" if not violations else "review_required",
            "violations": violations,
            "notes": (
                "No obvious over-promotional phrases detected. Still review manually before publishing."
                if not violations
                else "Remove or rewrite over-promotional sales phrases before publishing."
            ),
        }

    def readability_check(self, content: str) -> Dict[str, Any]:
        words = re.findall(r"\b\w+\b", content)
        sentences = re.split(r"[.!?]+", content)
        sentences = [s.strip() for s in sentences if s.strip()]
        avg_len = round(len(words) / max(len(sentences), 1), 1)
        score = max(0, min(100, int(100 - max(avg_len - 16, 0) * 3)))
        return {
            "score": score,
            "average_sentence_length": avg_len,
            "suggestions": [
                "Break long sentences into shorter ones." if avg_len > 22 else "Sentence length looks readable.",
                "Use simple language wherever possible.",
            ],
        }


def average_sentence_length(content: str) -> float:
    words = re.findall(r"\b\w+\b", content)
    sentences = [s for s in re.split(r"[.!?]+", content) if s.strip()]
    return len(words) / max(len(sentences), 1)


def make_slug(topic: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")
    return slug or "blog"


def make_meta_title(topic: str) -> str:
    title = f"{topic}: Complete Guide"
    return title[:60]


def make_meta_description(content: str) -> str:
    cleaned = re.sub(r"\s+", " ", re.sub(r"[#*_>`]", "", content)).strip()
    return cleaned[:157] + "..." if len(cleaned) > 160 else cleaned


def _extract_between(text: str, marker: str) -> str:
    idx = text.find(marker)
    if idx == -1:
        return ""
    return text[idx + len(marker):].split("\n", 1)[0].strip()
