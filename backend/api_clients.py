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
from pathlib import Path
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)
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
    """Gemini API client for blog content scoring, originality, and AI estimation."""

    def __init__(self, api_key: Optional[str] = None) -> None:
        self.api_key = api_key or os.getenv("GEMINI_API_KEY")

    async def analyze_content(self, content: str) -> Dict[str, Any]:
        """Analyze blog content using Gemini 2.0 Flash API or a rule-based fallback."""
        logger.info("Gemini analysis started")
        if not self.api_key or self.api_key.startswith("your_"):
            logger.warning("GEMINI_API_KEY not configured or placeholder. Using local fallback scoring.")
            logger.info("Gemini fallback used")
            return self._get_fallback_values(content)

        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key={self.api_key}"
        
        prompt = f"""
        Analyze the following blog post and perform a comprehensive quality, SEO, originality, and AI detection scan.
        
        Blog Content:
        \"\"\"{content}\"\"\"
        
        Return a JSON object containing exactly the following keys:
        - "content_score": (integer 0-100) representing overall quality, depth, and structure.
        - "seo_score": (integer 0-100) representing keyword optimization, headings, and readability.
        - "ai_probability": (integer 0-100) probability that the text is AI-generated (e.g. from robotic patterns, transitions, or style).
        - "human_written": (integer 0-100) probability that the text has human characteristics (typically 100 - ai_probability, but estimate based on flow and style).
        - "originality_score": (integer 0-100) representing the estimated uniqueness/originality of the text (higher is more original/unique).
        - "plagiarism_risk": (integer 0-100) representing estimated plagiarism/similarity risk index (0 = very low risk, 100 = very high risk).
        - "suggestions": (list of strings) actionable suggestions for improvement regarding SEO, readability, originality, or style. Provide 3-5 high-quality recommendations.
        
        Ensure your response is valid JSON matching this schema. Do not include any markdown comments, extra explanation text, or wrapping except the raw JSON object.
        """

        payload = {
            "contents": [{
                "parts": [{
                    "text": prompt
                }]
            }],
            "generationConfig": {
                "responseMimeType": "application/json"
            }
        }

        headers = {
            "Content-Type": "application/json"
        }

        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    url,
                    json=payload,
                    headers=headers,
                    timeout=aiohttp.ClientTimeout(total=20)
                ) as resp:
                    text = await resp.text()
                    if resp.status >= 400:
                        logger.error("Gemini API error %s: %s", resp.status, text)
                        logger.info("Gemini fallback used")
                        return self._get_fallback_values(content)
                    
                    data = json.loads(text)
                    candidate = data.get("candidates", [])[0]
                    content_part = candidate.get("content", {}).get("parts", [])[0]
                    raw_json = content_part.get("text", "").strip()
                    
                    # Clean markdown code block wrapping if present
                    if raw_json.startswith("```"):
                        lines = raw_json.split("\n")
                        if lines[0].startswith("```json") or lines[0].startswith("```"):
                            raw_json = "\n".join(lines[1:-1]).strip()
                    
                    result = json.loads(raw_json)
                    
                    # Validate key presence
                    required_keys = ["content_score", "seo_score", "ai_probability", "human_written", "originality_score", "plagiarism_risk", "suggestions"]
                    for key in required_keys:
                        if key not in result:
                            raise ValueError(f"Missing key in Gemini response: {key}")
                    
                    logger.info("Gemini analysis successful")
                    return result
        except Exception as e:
            logger.error("Exception during Gemini API analysis call: %s", str(e))
            logger.info("Gemini fallback used")
            return self._get_fallback_values(content)

    def _get_fallback_values(self, content: str) -> Dict[str, Any]:
        """Generate local rule-based scores as a fallback if Gemini is not available or fails."""
        lower_content = content.lower() if content else ""
        words = re.findall(r"\b\w+\b", lower_content)
        word_count = len(words)
        
        # 1. AI Probability Estimation (based on typical clichés)
        common_ai_phrases = [
            "in today's digital landscape",
            "unlock the power",
            "game-changing",
            "revolutionize",
            "delve into",
            "cutting-edge",
            "seamless experience",
            "transforming the way",
            "key to scaling",
            "massive efficiency gains",
        ]
        ai_phrase_hits = sum(1 for phrase in common_ai_phrases if phrase in lower_content)
        
        sentences = [s.strip() for s in re.split(r"[.!?]+", content) if s.strip()] if content else []
        long_sentences = sum(1 for s in sentences if len(s.split()) > 35)
        
        # Base 6% if very clean, scaling up based on clichés and long sentences
        ai_probability = min(90, 6 + ai_phrase_hits * 10 + long_sentences * 5)
        human_written = 100 - ai_probability
        
        # 2. Originality Score Estimation & Plagiarism Risk
        originality_score = max(50, 100 - (ai_phrase_hits * 4 + long_sentences * 2))
        plagiarism_risk = 100 - originality_score
        
        # 3. SEO Score Heuristics
        len_score = 30 if 700 <= word_count <= 2000 else 20 if word_count > 0 else 10
        heading_count = len(re.findall(r"^#{1,3}\s+", content, re.MULTILINE)) if content else 0
        heading_score = 30 if heading_count >= 3 else 15 if heading_count > 0 else 5
        paragraphs = [p for p in content.split("\n\n") if p.strip()] if content else []
        para_score = 30 if len(paragraphs) >= 4 else 15 if len(paragraphs) > 0 else 5
        
        seo_score = min(100, len_score + heading_score + para_score + 10)
        
        # 4. Content Score: average of others
        content_score = int((seo_score + originality_score + human_written) / 3)
        
        # 5. Suggestions
        suggestions = []
        if ai_probability > 25:
            suggestions.append("Vary sentence structures and edit out common AI transition cliches.")
        if originality_score < 90:
            suggestions.append("Rewrite sections that match common phrasing templates to improve originality.")
        if heading_count < 3:
            suggestions.append("Add more subheadings (H2/H3) to structure the document clearly.")
        if word_count < 500:
            suggestions.append("Expand on key concepts to add more depth and meet ideal length requirements.")
        if not suggestions:
            suggestions.append("Content looks well-structured. Consider adding real-world examples for deeper depth.")
            
        return {
            "content_score": content_score,
            "seo_score": seo_score,
            "ai_probability": ai_probability,
            "human_written": human_written,
            "originality_score": originality_score,
            "plagiarism_risk": plagiarism_risk,
            "suggestions": suggestions
        }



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

        # Basic structure checks
        has_headings = bool(re.search(r"^#{1,3}\s+|\n[A-Z][^\n]{5,80}\n", content, re.MULTILINE))
        heading_count = len(re.findall(r"^#{1,3}\s+", content, re.MULTILINE))
        paragraph_count = len([p for p in content.split("\n\n") if p.strip()])

        # SEO feature checks
        lower_content = content.lower()
        has_faq = "faq" in lower_content or "frequently asked questions" in lower_content
        has_conclusion = "conclusion" in lower_content or "final thoughts" in lower_content
        has_intro_keyword = any(term in lower_content[:500] for term in primary_terms) if primary_terms else False
        has_keyword_in_heading = any(
            term in heading.lower()
            for heading in re.findall(r"^#{1,3}\s+(.+)", content, re.MULTILINE)
            for term in primary_terms
        ) if primary_terms else False

        avg_sentence_len = average_sentence_length(content)

        # Score calculation
        length_score = 20 if 700 <= word_count <= 1800 else 14 if 500 <= word_count <= 2200 else 8
        keyword_score = 20 if 0.6 <= density <= 3.0 else 12 if density > 0 else 5
        structure_score = 20 if has_headings and heading_count >= 3 else 12 if has_headings else 5
        readability_score = 20 if avg_sentence_len <= 20 else 14 if avg_sentence_len <= 25 else 8
        seo_features_score = 0
        seo_features_score += 5 if has_faq else 0
        seo_features_score += 5 if has_conclusion else 0
        seo_features_score += 5 if has_intro_keyword else 0
        seo_features_score += 5 if has_keyword_in_heading else 0

        seo_score = min(
            100,
            length_score + keyword_score + structure_score + readability_score + seo_features_score
        )

        recommendations = []
        if not has_faq:
            recommendations.append("Add an FAQ section to answer common reader questions.")
        if not has_conclusion:
            recommendations.append("Add a clear conclusion or final thoughts section.")
        if not has_intro_keyword:
            recommendations.append("Use the primary keyword naturally in the introduction.")
        if not has_keyword_in_heading:
            recommendations.append("Use the primary keyword in at least one heading.")
        if density == 0:
            recommendations.append("Include the primary keyword naturally in the blog.")
        elif density > 3.0:
            recommendations.append("Reduce keyword repetition to avoid keyword stuffing.")
        if avg_sentence_len > 25:
            recommendations.append("Break long sentences into shorter, clearer sentences.")
        if heading_count < 3:
            recommendations.append("Add more headings/subheadings for better structure.")

        if not recommendations:
            recommendations.append("SEO structure looks good. Review manually before publishing.")

        return {
            "seo_score": seo_score,
            "word_count": word_count,
            "keyword_density": density,
            "meta_title": make_meta_title(topic),
            "meta_description": make_meta_description(content),
            "slug": make_slug(topic),
            "checks": {
                "heading_count": heading_count,
                "paragraph_count": paragraph_count,
                "has_faq": has_faq,
                "has_conclusion": has_conclusion,
                "has_intro_keyword": has_intro_keyword,
                "has_keyword_in_heading": has_keyword_in_heading,
                "average_sentence_length": round(avg_sentence_len, 1),
            },
            "recommendations": recommendations,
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
    after_marker = text[idx + len(marker):].strip()
    for line in after_marker.split("\n"):
        line_clean = line.strip()
        if line_clean:
            return line_clean
    return ""

