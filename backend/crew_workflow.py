"""Direct AI workflow for ASMBlog AI.

No CrewAI dependency is required in this version. The workflow still behaves like
multiple agents: title, content angle, structure, writer, intro, conclusion,
humanizer, SEO, compliance, and readability.
"""

from __future__ import annotations

import asyncio
import logging
import random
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
    user_id: str | None = None


GENERAL_SYSTEM_PROMPT = """
You are ASMBlog AI, an expert professional blog writing assistant.
Write informative, engaging, and high-quality blog posts formatted in professional blogging style:
- Use clear structural Markdown headings (## for main sections, ### for subsections).
- Ensure there is proper double-newline spacing (\\n\\n) between all paragraphs, headers, list items, and blockquotes.
- Format Key Takeaways or important highlights using Markdown blockquotes (> ).
- Keep paragraphs short (3-4 sentences maximum) and easy to read.
- Avoid generic AI patterns or robotic phrasing. Use natural transitions and compelling arguments.
""".strip()


INDUSTRY_OUTLINE_TEMPLATES = {
    "agriculture": [
        "Industry Context and Current Challenges",
        "Technology and Process Applications",
        "Productivity, Yield, or Operational Benefits",
        "Risks, Limitations, and Adoption Barriers",
        "Future Trends and Opportunities"
    ],
    "food": [
        "Market Context and Consumer Demand",
        "Production or Service Workflow",
        "Quality, Safety, and Distribution Factors",
        "Business Growth Opportunities",
        "Future Trends in the Food Industry"
    ],
    "hospitality_travel": [
        "Customer Expectations and Market Trends",
        "Service Experience and Operational Challenges",
        "Technology and Personalization Opportunities",
        "Revenue, Branding, and Customer Retention",
        "Future of Hospitality and Travel"
    ],
    "logistics": [
        "Supply Chain Context",
        "Operational Challenges",
        "Technology and Automation Use Cases",
        "Cost, Speed, and Efficiency Benefits",
        "Future of Logistics and Delivery"
    ],
    "retail_ecommerce": [
        "Changing Consumer Behavior",
        "Digital Commerce and Sales Channels",
        "Customer Experience and Personalization",
        "Inventory, Pricing, and Fulfillment",
        "Future Retail Trends"
    ],
    "fashion_lifestyle": [
        "Market Trends and Consumer Preferences",
        "Design, Branding, and Product Positioning",
        "Digital Marketing and Customer Engagement",
        "Supply Chain and Sustainability Factors",
        "Future Opportunities"
    ],
    "technology": [
        "Current Technology Landscape",
        "Core Applications and Use Cases",
        "Business and User Benefits",
        "Security, Scalability, and Implementation Challenges",
        "Future Technology Trends"
    ],
    "finance": [
        "Financial Industry Context",
        "Use Cases in Finance",
        "Risk Management and Compliance",
        "Customer and Business Benefits",
        "Future of Financial Services"
    ],
    "real_estate_construction": [
        "Market Context and Industry Challenges",
        "Planning, Design, or Property Applications",
        "Customer, Investor, or Operational Benefits",
        "Risk, Compliance, and Cost Factors",
        "Future Trends"
    ],
    "energy_environment": [
        "Industry Context and Sustainability Drivers",
        "Technology and Infrastructure Applications",
        "Efficiency, Cost, and Environmental Benefits",
        "Regulatory and Implementation Challenges",
        "Future Outlook"
    ],
    "healthcare": [
        "Healthcare Context and Current Challenges",
        "Medical or Operational Applications",
        "Benefits for Patients and Providers",
        "Compliance, Ethics, and Risk Factors",
        "Future of Healthcare"
    ],
    "education": [
        "Education Landscape and Learning Challenges",
        "Applications in Teaching or Training",
        "Benefits for Students and Institutions",
        "Limitations, Accessibility, and Ethics",
        "Future of Learning"
    ],
    "media_marketing": [
        "Audience and Market Context",
        "Content, Campaign, or Communication Strategy",
        "Engagement, Branding, and Growth Benefits",
        "Measurement, Trust, and Competition Challenges",
        "Future Trends"
    ],
    "business_services": [
        "Business Context and Operational Challenges",
        "Service Delivery or Consulting Applications",
        "Efficiency, Growth, and Client Benefits",
        "Risk, Compliance, and Process Challenges",
        "Future Opportunities"
    ],
    "legal_government": [
        "Regulatory or Public Service Context",
        "Use Cases and Process Applications",
        "Compliance, Transparency, and Risk Management",
        "Citizen, Client, or Organizational Benefits",
        "Future Outlook"
    ],
    "manufacturing": [
        "Manufacturing Context and Industry Challenges",
        "Production, Automation, and Quality Applications",
        "Efficiency, Cost, and Supply Chain Benefits",
        "Safety, Maintenance, and Implementation Risks",
        "Future of Manufacturing"
    ],
    "consumer_services": [
        "Customer Needs and Service Market Context",
        "Service Delivery Challenges",
        "Technology, Quality, and Convenience Factors",
        "Customer Satisfaction and Business Benefits",
        "Future Service Trends"
    ],
    "nonprofit_social": [
        "Mission, Community, and Social Context",
        "Programs, Services, or Outreach Applications",
        "Impact, Trust, and Stakeholder Benefits",
        "Funding, Measurement, and Operational Challenges",
        "Future Opportunities"
    ],
    "sports_entertainment": [
        "Audience and Industry Context",
        "Performance, Experience, or Content Applications",
        "Fan Engagement and Revenue Opportunities",
        "Operational and Brand Challenges",
        "Future Trends"
    ],
    "creative": [
        "Creative Industry Context",
        "Design, Content, or Production Applications",
        "Branding, Engagement, and Monetization Benefits",
        "Quality, Originality, and Competition Challenges",
        "Future Creative Opportunities"
    ],
    "outsourcing_support": [
        "Service Operations Context",
        "Workflow and Customer Support Challenges",
        "Automation, Quality, and Productivity Applications",
        "Cost, Training, and Service-Level Benefits",
        "Future of Outsourcing"
    ],
    "research_science": [
        "Research Context and Knowledge Gaps",
        "Methods, Tools, or Technology Applications",
        "Scientific, Business, or Public Benefits",
        "Accuracy, Ethics, and Validation Challenges",
        "Future Research Opportunities"
    ],
    "default": [
        "Industry Context",
        "Key Applications",
        "Benefits and Opportunities",
        "Challenges and Risks",
        "Future Trends"
    ],
}


INDUSTRY_EXAMPLES = {
    "agriculture": [
        "precision farming", "crop monitoring", "soil health analysis",
        "yield prediction", "agricultural drones"
    ],
    "food": [
        "food safety tracking", "quality control", "cold chain monitoring",
        "inventory planning", "consumer demand forecasting"
    ],
    "hospitality_travel": [
        "guest personalization", "booking automation", "dynamic pricing",
        "travel itinerary planning", "customer review analysis"
    ],
    "logistics": [
        "route optimization", "warehouse automation", "shipment tracking",
        "last-mile delivery planning", "demand forecasting"
    ],
    "retail_ecommerce": [
        "personalized recommendations", "inventory management", "cart abandonment recovery",
        "customer segmentation", "dynamic pricing"
    ],
    "fashion_lifestyle": [
        "trend forecasting", "virtual try-ons", "personalized product suggestions",
        "sustainable sourcing", "brand positioning"
    ],
    "technology": [
        "cloud automation", "cybersecurity monitoring", "data analytics",
        "software workflow automation", "AI-powered product features"
    ],
    "finance": [
        "fraud detection", "credit scoring", "risk analysis",
        "KYC automation", "investment insights"
    ],
    "real_estate_construction": [
        "property valuation", "construction planning", "smart building management",
        "buyer lead scoring", "project cost estimation"
    ],
    "energy_environment": [
        "energy demand forecasting", "carbon tracking", "renewable energy monitoring",
        "waste optimization", "sustainability reporting"
    ],
    "healthcare": [
        "medical imaging", "patient monitoring", "electronic health records",
        "telemedicine", "hospital workflow automation"
    ],
    "education": [
        "adaptive learning", "student performance analytics", "online assessments",
        "personalized learning paths", "learning management systems"
    ],
    "media_marketing": [
        "campaign optimization", "audience segmentation", "content personalization",
        "social media analytics", "SEO performance tracking"
    ],
    "business_services": [
        "client reporting", "workflow automation", "lead qualification",
        "business intelligence dashboards", "process optimization"
    ],
    "legal_government": [
        "document review", "compliance tracking", "case management",
        "public service automation", "identity verification"
    ],
    "manufacturing": [
        "predictive maintenance", "quality inspection", "production planning",
        "supply chain optimization", "factory automation"
    ],
    "consumer_services": [
        "service scheduling", "customer support automation", "field staff tracking",
        "quality feedback analysis", "repeat booking optimization"
    ],
    "nonprofit_social": [
        "donor management", "impact measurement", "volunteer coordination",
        "community outreach", "fundraising campaign analysis"
    ],
    "sports_entertainment": [
        "fan engagement", "performance analytics", "event ticketing",
        "content distribution", "sponsorship insights"
    ],
    "creative": [
        "portfolio presentation", "content ideation", "visual storytelling",
        "brand identity design", "creative workflow management"
    ],
    "outsourcing_support": [
        "ticket routing", "call quality analysis", "agent productivity tracking",
        "knowledge base automation", "customer satisfaction scoring"
    ],
    "research_science": [
        "data collection", "laboratory workflow tracking", "research trend analysis",
        "scientific reporting", "knowledge discovery"
    ],
    "default": [
        "industry use cases", "operational improvements", "customer experience",
        "business growth", "future trends"
    ],
}

INDUSTRY_KEYWORDS = {
    "agriculture": [
        "agriculture", "agribusiness", "agritech", "animal husbandry", "aquaculture",
        "forestry", "fishing", "organic farming"
    ],
    "food": [
        "food", "food production", "food processing", "food packaging", "food distribution",
        "beverage", "dairy", "meat", "bakery", "confectionery", "restaurant",
        "fast food", "cafes", "catering", "foodtech"
    ],
    "hospitality_travel": [
        "hospitality", "hotel", "resort", "travel", "tourism", "tour operations",
        "airlines", "airports", "railways", "shipping", "maritime", "cruise",
        "traveltech"
    ],
    "logistics": [
        "logistics", "supply chain", "warehousing", "freight", "courier",
        "last-mile", "delivery", "procurement", "sourcing", "import", "export",
        "customs brokerage"
    ],
    "retail_ecommerce": [
        "e-commerce", "retail", "wholesale", "marketplaces", "dropshipping",
        "subscription services", "direct sales", "retailtech"
    ],
    "fashion_lifestyle": [
        "luxury", "fashion", "apparel", "clothing", "textiles", "footwear",
        "jewelry", "watches", "cosmetics", "beauty", "personal care",
        "consumer goods", "home decor", "furniture", "home appliances"
    ],
    "technology": [
        "electronics", "mobile", "computer hardware", "semiconductors",
        "telecommunications", "internet service", "satellite", "networking",
        "cloud computing", "software", "saas", "information technology",
        "cybersecurity", "artificial intelligence", "machine learning",
        "data analytics", "big data", "blockchain", "web3", "cryptocurrency",
        "gaming", "esports", "virtual reality", "augmented reality",
        "robotics", "automation", "iot", "legaltech", "healthtech",
        "insurtech", "proptech", "martech", "hrtech", "govtech",
        "cleantech", "climatetech", "biotech", "nanotechnology",
        "quantum", "3d printing", "drone", "smart cities",
        "digital transformation", "managed it", "data centers", "hosting"
    ],
    "finance": [
        "fintech", "banking", "investment banking", "commercial banking",
        "microfinance", "credit", "insurance", "wealth management",
        "asset management", "venture capital", "private equity", "accounting",
        "auditing", "tax", "financial advisory", "risk management", "regtech"
    ],
    "real_estate_construction": [
        "real estate", "property", "commercial real estate", "residential real estate",
        "construction", "civil engineering", "architecture", "interior design",
        "urban planning", "infrastructure", "building materials"
    ],
    "energy_environment": [
        "mining", "oil", "gas", "petroleum", "natural gas", "renewable",
        "solar", "wind", "hydropower", "nuclear", "energy storage",
        "utilities", "water utilities", "waste management", "recycling",
        "environmental", "sustainability", "carbon management"
    ],
    "healthcare": [
        "healthcare", "hospital", "clinic", "medical", "biotechnology",
        "pharmaceutical", "life sciences", "diagnostics", "dental",
        "veterinary", "mental health", "fitness", "sports medicine",
        "nutrition", "public health"
    ],
    "education": [
        "education", "schools", "higher education", "universities",
        "vocational", "edtech", "online learning", "corporate training",
        "leadership development"
    ],
    "media_marketing": [
        "publishing", "printing", "media", "digital media", "broadcasting",
        "television", "radio", "film", "entertainment", "music", "podcasting",
        "advertising", "marketing", "digital marketing", "public relations",
        "brand management", "market research", "event management", "seo",
        "content marketing", "email marketing", "social media marketing",
        "affiliate marketing", "influencer marketing", "lead generation"
    ],
    "business_services": [
        "human resources", "recruitment", "staffing", "business consulting",
        "management consulting", "customer experience", "product management",
        "innovation management", "business intelligence"
    ],
    "legal_government": [
        "legal", "law firms", "compliance", "government", "public administration",
        "defense", "military", "aerospace", "aviation", "space technology",
        "identity verification", "security technology"
    ],
    "manufacturing": [
        "manufacturing", "industrial", "automotive", "automobile", "electric vehicles",
        "auto parts", "heavy equipment", "machinery", "chemicals", "plastics",
        "rubber", "metals", "steel", "aluminum", "paper", "packaging"
    ],
    "consumer_services": [
        "consumer services", "cleaning", "pest control", "laundry", "security services",
        "facility management", "home services", "plumbing", "electrical", "hvac",
        "landscaping", "repair", "maintenance", "pet services", "childcare",
        "senior care"
    ],
    "nonprofit_social": [
        "nonprofit", "charities", "religious", "social services",
        "international development", "trade associations", "professional associations",
        "membership organizations"
    ],
    "sports_entertainment": [
        "sports", "sports teams", "sports management", "sports marketing",
        "recreation", "theme parks", "casinos", "gambling", "lottery", "nightlife"
    ],
    "creative": [
        "art", "design", "photography", "graphic design", "animation",
        "creative services", "content creation", "blogging"
    ],
    "outsourcing_support": [
        "bpo", "kpo", "customer support", "call centers", "translation",
        "localization", "language services", "telemarketing"
    ],
    "research_science": [
        "research", "think tanks", "laboratories", "scientific", "geospatial",
        "surveying", "meteorology", "oceanography", "archaeology", "cultural heritage",
        "museums", "libraries", "archives"
    ],
}


def detect_industry_group(industry: str, topic: str = "", keywords: List[str] | None = None) -> str:
    combined_text = " ".join([
        industry or "",
        topic or "",
        " ".join(keywords or [])
    ]).lower()

    for group, terms in INDUSTRY_KEYWORDS.items():
        for term in terms:
            if term in combined_text:
                return group

    return "default"


def get_industry_outline(industry: str, topic: str = "", keywords: List[str] | None = None) -> List[str]:
    group = detect_industry_group(industry, topic, keywords)
    return INDUSTRY_OUTLINE_TEMPLATES.get(group, INDUSTRY_OUTLINE_TEMPLATES["default"])

def get_industry_examples(industry: str, topic: str = "", keywords: List[str] | None = None) -> List[str]:
    group = detect_industry_group(industry, topic, keywords)
    return INDUSTRY_EXAMPLES.get(group, INDUSTRY_EXAMPLES["default"])


def count_words(text: str) -> int:
    if not text:
        return 0
    return len(text.strip().split())



async def _emit(step_number: int, step_name: str, progress: int, message: str) -> Dict:
    return {
        "type": "step_progress",
        "step_number": step_number,
        "step_name": step_name,
        "total_steps": 10,
        "status": "in_progress",
        "progress": progress,
        "message": message,
    }


async def run_blog_workflow(blog_request: BlogRequest) -> AsyncGenerator[Dict, None]:
    """Run the blog workflow and stream progress events."""
    try:
        raw_topic = blog_request.topic.strip()
        topic = raw_topic
        custom_instructions = ""

        if "[Writing Instructions]:" in raw_topic:
            parts = raw_topic.split("[Writing Instructions]:")
            topic = parts[0].strip()
            custom_instructions = parts[1].strip()

        keywords_str = ", ".join(blog_request.keywords) if blog_request.keywords else topic
        audience = blog_request.target_audience or "general readers"
        word_count = blog_request.word_count or 750
        industry = blog_request.jurisdiction or "General Industry"
        variation_seed = random.randint(10000, 999999)

        # 1 Titles
        yield await _emit(1, "Generate Titles", 8, "Creating 3 simple, catchy blog titles...")
        titles_prompt = f"""
Generate exactly 3 blog titles.
Topic: {topic}
Keywords: {keywords_str}
Industry: {industry}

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

        # 2 Content Angle
        yield await _emit(2, "Generate Content Angle", 16, "Creating a unique industry-specific content angle...")
        angle_prompt = f"""
Generate ONE unique content angle for this blog.

Topic: {topic}
Keywords: {keywords_str}
Industry: {industry}
Audience: {audience}
Tone: {blog_request.tone}
Variation Seed: {variation_seed}

Rules:
- Preserve the user's intent exactly.
- Do NOT change the requested article type or tone.
- Make the angle specific to the industry.
- Avoid generic angles like "Benefits of..." or "Complete Guide to...".
- If the same topic is generated again, this angle should be different.
- Return only one short angle/title idea.
""".strip()

        content_angle = await groq_client.generate_content(
            angle_prompt,
            system="You are a content strategist. Generate a unique, industry-specific blog angle.",
            max_tokens=180
        )
        content_angle = content_angle.strip().strip('"')
        yield {"type": "step_complete", "step_number": 2, "step_name": "Generate Content Angle", "content": content_angle}
        await asyncio.sleep(0.15)

        # 3 Structure
        yield await _emit(3, "Create Blog Structure", 26, "Preparing industry-specific headings and subheadings...")

        outline_sections = get_industry_outline(industry, topic, blog_request.keywords)
        outline_text = "\n".join(f"- {section}" for section in outline_sections)

        industry_examples = get_industry_examples(industry, topic, blog_request.keywords)
        examples_text = "\n".join(f"- {example}" for example in industry_examples)

        structure_prompt = f"""
Create a practical, industry-specific blog structure.

Topic: {topic}
Content Angle: {content_angle}
Selected Keywords: {keywords_str}
Industry: {industry}
Audience: {audience}
Word Limit: {word_count}
Variation Seed: {variation_seed}

Use this industry-specific outline direction:
{outline_text}

Must include:
- Introduction
- 5 main headings with short subpoints
- Conclusion
- No advertising language

Rules:
- Do NOT create a generic structure.
- Make the headings specific to the industry.
- Preserve the user's topic, keyword, audience, and tone.
- If the same input is generated again, vary the structure and subheading order.
"""
        if custom_instructions:
            structure_prompt += f"\n- Additional Custom Formatting and Section Rules:\n{custom_instructions}\n"

        structure_prompt = structure_prompt.strip()

        structure = await groq_client.generate_content(structure_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=800)
        yield {"type": "step_complete", "step_number": 3, "step_name": "Create Blog Structure", "content": structure}
        await asyncio.sleep(0.15)

        # 4 Full Blog
        yield await _emit(4, "Write Blog Post", 40, "Writing the full blog post with unique angle and industry-specific structure...")
        blog_prompt = f"""
Write a complete, high-quality, and detailed blog post based on the structure below.

Topic: {topic}
Content Angle: {content_angle}
Keywords: {keywords_str}
Industry: {industry}
Industry-Specific Examples:
{examples_text}
Audience: {audience}
Tone: {blog_request.tone}
Target Length: {word_count} words

Requirements:
- Minimum length: {word_count - 50} words
- Maximum length: {word_count + 50} words
- Never generate less than the minimum.
- Expand each section with examples, explanations, and practical insights.
- Ensure all sections are fully developed.
- Use the complete word budget.
Variation Seed: {variation_seed}
"""
        if custom_instructions:
            blog_prompt += f"\nWriting Instructions to follow:\n{custom_instructions}\n"

        blog_prompt += f"""
Structure to follow:
{structure}

Rules:
- Write a highly comprehensive and engaging blog post of approximately {word_count} words. Do not truncate the content.
- Follow the content angle strongly throughout the article.
- Make the examples, use cases, and challenges specific to the selected industry.
- Use the provided industry-specific examples naturally throughout the article.
- Include at least 2-3 relevant examples from the provided list.
- Avoid generic examples from unrelated industries.
- Do not use the same generic introduction pattern every time.
- Do not use the same heading pattern for every industry.
- Format the blog with professional blogging standards: use clear, hierarchy-based Markdown headings (## and ###).
- Separate all paragraphs, lists, and sections with double newlines (\\n\\n). Do not use non-breaking space characters like '&nbsp;' or ' ' for empty lines.
- Avoid clumped text. Use lists (bullet or numbered) for steps or details.
- Avoid over-promotional language. Focus on educational, informative, and engaging content.
- Keep language simple, readable, and human-like.
- Include general awareness, tips, guidelines, and practical steps.
- Do not invent false claims, statistics, or fake reviews.
""".strip()

        raw_blog = await groq_client.generate_content(blog_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=2600)
        yield {"type": "step_complete", "step_number": 4, "step_name": "Write Blog Post", "content": raw_blog[:600] + "..."}
        await asyncio.sleep(0.15)

        # 5 Intro rewrite
        yield await _emit(5, "Reframe Introduction", 52, "Rewriting intro in 80–100 words and 2 paragraphs...")
        intro_prompt = f"""
From this blog, rewrite only the introduction.

Content Angle:
{content_angle}

Requirements:
- 80 to 100 words
- Exactly 2 short paragraphs
- Clearly include the aim of the blog
- Simple language
- Avoid generic opening lines

Blog:
{raw_blog}
""".strip()

        intro = await groq_client.generate_content(intro_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=350)
        yield {"type": "step_complete", "step_number": 5, "step_name": "Reframe Introduction", "content": intro}
        await asyncio.sleep(0.15)

        # 6 Conclusion rewrite
        yield await _emit(6, "Reframe Conclusion", 64, "Rewriting conclusion with non-advertising author mention...")
        author_line = ""
        if blog_request.author_name or blog_request.author_website:
            author_line = f"Author name: {blog_request.author_name}. Author website: {blog_request.author_website}."

        conclusion_prompt = f"""
Rewrite only the conclusion for the blog.

Content Angle:
{content_angle}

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
        yield {"type": "step_complete", "step_number": 6, "step_name": "Reframe Conclusion", "content": conclusion}
        await asyncio.sleep(0.15)

        # 7 Humanize + final compose
        yield await _emit(7, "Humanize Blog", 76, "Making the article natural, readable and professional...")
        humanize_prompt = f"""
Rewrite, polish, and optimize the following full blog post for human readability, flow, and professional blogging format.

Topic:
{topic}

Content Angle:
{content_angle}

Industry:
{industry}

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
- Preserve the unique content angle.
- Preserve the industry-specific structure.
- Ensure the final output follows a clean, professional blogging layout with hierarchical headings (## and ###) and proper paragraph spacing (double newlines).
- Avoid robotic wording, AI clichés (e.g., "in today's fast-paced world", "delve", "testament to"), and over-promotional sales language.
- Keep the final output length around {word_count} words.
- Return ONLY the final polished blog post. Do not add intro/outro notes.
""".strip()

        final_blog = await groq_client.generate_content(humanize_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=2800)
        actual_words = count_words(final_blog)
        logger.info(f"Word Count Check | Target={word_count} | Generated={actual_words}")

        # Auto-expand if too short (less than 90% of target word count)
        if actual_words < (word_count * 0.90):
            missing_words = word_count - actual_words
            logger.info(f"Blog too short ({actual_words} words). Expanding by approximately {missing_words} words to reach target of {word_count} words.")
            
            expand_prompt = f"""
You are a professional blog editor. The following blog post is too short ({actual_words} words) and needs to be expanded to reach its target of {word_count} words.
Please expand the blog post by adding approximately {missing_words} words.

Requirements:
- Preserve all existing headings and markdown structure.
- Add real-world examples, case studies, practical tips, and detailed explanations to the existing sections to expand their depth.
- Keep the writing style, tone, and formatting consistent.
- Return ONLY the full, complete expanded blog post. Do not add any introductory or concluding comments.

BLOG TO EXPAND:
{final_blog}
"""
            final_blog = await groq_client.generate_content(expand_prompt, system=GENERAL_SYSTEM_PROMPT, max_tokens=2800)
            actual_words = count_words(final_blog)
            logger.info(f"Expanded Blog Word Count={actual_words}")

        yield {"type": "step_complete", "step_number": 7, "step_name": "Humanize Blog", "content": final_blog[:600] + "..."}
        await asyncio.sleep(0.15)

        # 8 SEO
        yield await _emit(8, "SEO Analyzer", 86, "Calculating SEO score, slug and meta description...")
        seo = analysis_service.seo_check(final_blog, blog_request.keywords, topic)
        yield {"type": "step_complete", "step_number": 8, "step_name": "SEO Analyzer", "content": f"SEO Score: {seo['seo_score']}/100 | Words: {seo['word_count']}"}
        await asyncio.sleep(0.15)

        # 9 Compliance
        yield await _emit(9, "Content Compliance Check", 94, "Checking for promotional and guarantee phrases...")
        compliance = analysis_service.compliance_check(final_blog)
        yield {"type": "step_complete", "step_number": 9, "step_name": "Content Compliance Check", "content": f"Status: {compliance['status']}"}
        await asyncio.sleep(0.15)

        # 10 Readability
        yield await _emit(10, "Readability Check", 99, "Checking sentence length and readability...")
        readability = analysis_service.readability_check(final_blog)
        yield {"type": "step_complete", "step_number": 10, "step_name": "Readability Check", "content": f"Readability Score: {readability['score']}/100"}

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
                "content_angle": content_angle,
                "industry": industry,
                "industry_outline": outline_sections,
                "variation_seed": variation_seed,
            },
            "message": "Blog generation workflow completed successfully.",
        }

    except Exception as exc:
        logger.exception("Error in ASMBlog AI workflow")
        yield {"type": "error", "message": str(exc)}