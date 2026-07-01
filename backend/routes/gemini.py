from fastapi import APIRouter
from api_clients import GeminiClient
from schemas import GeminiAnalyzeRequest

router = APIRouter(prefix="/api/gemini", tags=["gemini"])

@router.get("/test")
async def test_gemini():
    client = GeminiClient()
    result = await client.analyze_content("This is a test blog about AI in healthcare.")
    return result


@router.post("/analyze")
async def analyze_with_gemini(request: GeminiAnalyzeRequest):
    client = GeminiClient()
    result = await client.analyze_content(request.content)
    return result
