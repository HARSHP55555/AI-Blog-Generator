# LexBlog AI - Updated AI-Only Version

This version removes the broken `crewai_tools` import and makes the project focus only on the AI workflow.

## What changed

- Removed direct CrewAI tool dependency that caused: `ImportError: cannot import name 'tool' from crewai_tools`.
- Added a stable direct AI workflow in `backend/crew_workflow.py`.
- Added 9-step legal blog workflow:
  1. Generate 3 titles
  2. Create blog structure
  3. Write legal blog
  4. Reframe introduction
  5. Reframe conclusion
  6. Humanize content
  7. SEO analysis
  8. Legal compliance check
  9. Readability check
- Added optional author name and author website fields.
- Added SEO/compliance/readability result cards in frontend.
- Added backend `.env.example` and root `.env.example`.
- Added `next.config.mjs` LAN dev-origin fix.

## Backend setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env .env
```

Now open `backend/.env` and add your real Groq key:

```env
GROQ_API_KEY=gsk_your_real_key_here
GROQ_MODEL=llama-3.3-70b-versatile
GEMINI_API_KEY=optional_gemini_api_key_here
FRONTEND_URL=http://localhost:3000
```

Start backend:

```bash
uvicorn main:app --reload
```

Open:

```txt
http://127.0.0.1:8000/docs
```

## Frontend setup

```bash
npm install
copy .env .env.local
npm run dev
```

Open:

```txt
http://localhost:3000
```

## Important

Do not paste your API key into `.env.example`. Put real keys only in `.env` or `.env.local`.
