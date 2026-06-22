"""Direct AI workflow for ASMBlog AI.

No CrewAI dependency is required in this version. The workflow still behaves like
multiple agents: title, structure, writer, intro, conclusion, humanizer, SEO,
compliance, and readability.
"""

from __future__ import annotations

import asyncio
import logging
from typing import AsyncGenerator, Dict, List

from pydantic import BaseModel, Field

from api_clients import GroqClient, AnalysisService

logger = logging.getLogger(__name__)

groq_client = GroqClient()
analysis_service = AnalysisService()


class BlogRequest(BaseModel):
    topic: str
    keywords: List[str] = Field(default_factory=list)
    target_audience: str = "general readers"
    tone: str = "professional"
    jurisdiction: str = ""
    word_count: int = 750
    author_name: str = ""
    author_website: str = ""


GENERAL_SYSTEM_PROMPT = """
You are ASMBlog AI, an expert professional blog writing assistant.
Write informative, engaging, and high-quality blog posts formatted in professional blogging style:
- Use clear structural Markdown headings (## for main sections, ### for subsections).
- Ensure there is proper double-newline spacing (\n\n) between all paragraphs, headers, list items, and blockquotes.
- Format Key Takeaways or important highlights using Markdown blockquotes (> ).
- Keep paragraphs short (3-4 sentences maximum) and easy to read.
- Avoid generic AI patterns or robotic phrasing. Use natural transitions and compelling arguments.
""".strip()


async def _emit(step_number: int, step_name: str, progress: int, message: str) -> Dict:
    return {
        "type": "step_progress",
        "step_number": step_number,
        "step_name": step_name,
        "total_steps": 9,
        "status": "in_progress",
        "progress": progress,
        "message": message,
    }


async def run_blog_workflow(blog_request: BlogRequest) -> AsyncGenerator[Dict, None]:
    """Run the legal-blog workflow and stream progress events."""
    try:
        raw_topic = blog_request.topic.strip()
        topic = raw_topic
        custom_instructions = ""
        
        # Check if writing instructions are appended in the topic string
        if "[Writing Instructions]:" in raw_topic:
            parts = raw_topic.split("[Writing Instructions]:")
            topic = parts[0].strip()
            custom_instructions = parts[1].strip()

        keywords_str = ", ".join(blog_request.keywords) if blog_request.keywords else topic
        audience = blog_request.target_audience or "general readers"
        word_count = blog_request.word_count or 750
        jurisdiction = blog_request.jurisdiction or "India"

        # 1 Titles
        yield await _emit(1, "Generate Titles", 10, "Creating 3 simple, catchy blog titles...")
        titles_prompt = f"""
Generate exactly 3 blog titles.
Topic: {topic}
Keywords: {keywords_str}

Rules:
- Simple and catchy
- Attractive but not clickbait
- Clear and compelling point of view
- SEO friendly
- Return as numbered list only
""".strip()
        titles = await groq_client.generate_content(titles_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=400)
        yield {"type": "step_complete", "step_number": 1, "step_name": "Generate Titles", "content": titles}
        await asyncio.sleep(0.15)

        # 2 Structure
        yield await _emit(2, "Create Blog Structure", 20, "Preparing introduction, headings, subheadings and conclusion...")
        structure_prompt = f"""
Create a practical blog structure.
Topic: {topic}
Selected keywords: {keywords_str}
Audience: {audience}
Word limit: {word_count}

Must include:
- Introduction
- 5 main headings with short subpoints
- Conclusion
- No advertising language
"""
        if custom_instructions:
            structure_prompt += f"\n- Additional Custom Formatting and Section Rules:\n{custom_instructions}\n"
        structure_prompt = structure_prompt.strip()

        structure = await groq_client.generate_content(structure_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=700)
        yield {"type": "step_complete", "step_number": 2, "step_name": "Create Blog Structure", "content": structure}
        await asyncio.sleep(0.15)

        # 3 Full Blog
        yield await _emit(3, "Write Blog Post", 38, "Writing the full blog post with authentic, engaging information...")
        blog_prompt = f"""
Write a complete, high-quality, and detailed blog post based on the structure below.

Topic: {topic}
Keywords: {keywords_str}
Audience: {audience}
Tone: {blog_request.tone}
Target length: {word_count} words
"""
        if custom_instructions:
            blog_prompt += f"\nWriting Instructions to follow:\n{custom_instructions}\n"

        blog_prompt += f"""
Structure to follow:
{structure}

Rules:
- Write a highly comprehensive and engaging blog post of approximately {word_count} words. Do not truncate the content.
- Format the blog with professional blogging standards: use clear, hierarchy-based Markdown headings (## and ###).
- Separate all paragraphs, lists, and sections with double newlines (\n\n). Do not use non-breaking space characters like '&nbsp;' or ' ' for empty lines.
- Avoid clumped text. Use lists (bullet or numbered) for steps or details.
- Avoid over-promotional language. Focus on educational, informative, and engaging content.
- Keep language simple, readable, and human-like.
- Include general awareness, tips, guidelines, and practical steps.
- Do not invent false claims, statistics, or fake reviews.
""".strip()
        raw_blog = await groq_client.generate_content(blog_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=2300)
        yield {"type": "step_complete", "step_number": 3, "step_name": "Write Blog Post", "content": raw_blog[:600] + "..."}
        await asyncio.sleep(0.15)

        # 4 Intro rewrite
        yield await _emit(4, "Reframe Introduction", 50, "Rewriting intro in 80–100 words and 2 paragraphs...")
        intro_prompt = f"""
From this blog, rewrite only the introduction.
Requirements:
- 80 to 100 words
- Exactly 2 short paragraphs
- Clearly include the aim of the blog
- Simple language

Blog:
{raw_blog}
""".strip()
        intro = await groq_client.generate_content(intro_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=350)
        yield {"type": "step_complete", "step_number": 4, "step_name": "Reframe Introduction", "content": intro}
        await asyncio.sleep(0.15)

        # 5 Conclusion rewrite
        yield await _emit(5, "Reframe Conclusion", 62, "Rewriting conclusion with non-advertising author mention...")
        author_line = ""
        if blog_request.author_name or blog_request.author_website:
            author_line = f"Author name: {blog_request.author_name}. Author website: {blog_request.author_website}."
        conclusion_prompt = f"""
Rewrite only the conclusion for the blog.
Requirements:
- 60 to 80 words
- Exactly 2 short paragraphs
- Mention the author naturally only if provided
- Must not sound like advertisement
- End with a general concluding summary
{author_line}

Blog:
{raw_blog}
""".strip()
        conclusion = await groq_client.generate_content(conclusion_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=350)
        yield {"type": "step_complete", "step_number": 5, "step_name": "Reframe Conclusion", "content": conclusion}
        await asyncio.sleep(0.15)

        # 6 Humanize + final compose
        yield await _emit(6, "Humanize Blog", 74, "Making the article natural, readable and professional...")
        humanize_prompt = f"""
Rewrite, polish, and optimize the following full blog post for human readability, flow, and professional blogging format.

Revised Introduction:
{intro}

Original Blog Body:
{raw_blog}

Revised Conclusion:
{conclusion}
"""
        if custom_instructions:
            humanize_prompt += f"\nImportant: Ensure all requested sections (such as FAQs, Key Takeaways, CTAs, or internal links) from the instructions below are preserved and fully written out in the final output:\n{custom_instructions}\n"

        humanize_prompt += f"""
Rules for Polishing:
- Combine the revised introduction, the original blog body, and the revised conclusion into one unified, cohesive blog post.
- Ensure the final output follows a clean, professional blogging layout with hierarchical headings (## and ###) and proper paragraph spacing (double newlines).
- Avoid robotic wording, AI clichés (e.g., "in today's fast-paced world", "delve", "testament to"), and over-promotional sales language.
- Keep the final output length around {word_count} words.
- Return ONLY the final polished blog post. Do not add intro/outro notes (like "Here is the polished blog post:").
""".strip()
        final_blog = await groq_client.generate_content(humanize_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=2600)
        yield {"type": "step_complete", "step_number": 6, "step_name": "Humanize Blog", "content": final_blog[:600] + "..."}
        await asyncio.sleep(0.15)

        # 7 SEO
        yield await _emit(7, "SEO Analyzer", 84, "Calculating SEO score, slug and meta description...")
        seo = analysis_service.seo_check(final_blog, blog_request.keywords, topic)
        yield {"type": "step_complete", "step_number": 7, "step_name": "SEO Analyzer", "content": f"SEO Score: {seo['seo_score']}/100 | Words: {seo['word_count']}"}
        await asyncio.sleep(0.15)

        # 8 Compliance
        yield await _emit(8, "Content Compliance Check", 92, "Checking for promotional and guarantee phrases...")
        compliance = analysis_service.compliance_check(final_blog)
        yield {"type": "step_complete", "step_number": 8, "step_name": "Content Compliance Check", "content": f"Status: {compliance['status']}"}
        await asyncio.sleep(0.15)

        # 9 Readability
        yield await _emit(9, "Readability Check", 98, "Checking sentence length and readability...")
        readability = analysis_service.readability_check(final_blog)
        yield {"type": "step_complete", "step_number": 9, "step_name": "Readability Check", "content": f"Readability Score: {readability['score']}/100"}

        yield {
            "type": "complete",
            "final_blog": final_blog,
            "titles": titles,
            "structure": structure,
            "metadata": {
                "seo": seo,
                "compliance": compliance,
                "readability": readability,
                "intro": intro,
                "conclusion": conclusion,
            },
            "message": "Blog generation workflow completed successfully.",
        }

    except Exception as exc:
        logger.exception("Error in ASMBlog AI workflow")
        yield {"type": "error", "message": str(exc)}
