# LexBlog AI - Comprehensive Project Documentation & Summary

LexBlog AI is a high-performance, AI-driven SaaS blogging and content optimization platform. It utilizes a Next.js frontend, a FastAPI backend, MongoDB Atlas storage, and state-of-the-art LLMs (Groq and Google Gemini) to deliver a seamless multi-agent blog writing, plagiarism checking, and publishing workflow.

---

## 1. Overview

LexBlog AI is designed to automate and humanize the content creation process. The platform allows users to generate fully formatted, SEO-optimized articles in real time. It features:
* **Separated Workspace Architecture**: Distinct `frontend/` and `backend/` modules for clean maintenance.
* **Agentic Workflows**: Multi-step AI generations simulating specialized research, writing, SEO, and copywriting agents.
* **MongoDB Persistence**: Real-time storage of users, posts, media files, and editorial calendar events.
* **Integrations**: Auto-publishing content directly to Jekyll/Hugo-compliant GitHub repositories.

```
+-------------------------------------------------------+
|                 NEXT.JS 19 FRONTEND                   |
|  - Zustand state    - TailwindCSS   - WebSocket client |
+---------------------------+---------------------------+
                            | HTTP / WS Requests (Port 8000)
                            v
+-------------------------------------------------------+
|                  FASTAPI BACKEND                      |
|  - Modular routers  - PyMongo Store - Groq & Gemini   |
+---------------------------+---------------------------+
                            |
         +------------------+------------------+
         v                                     v
+------------------+                 +------------------+
|  MONGODB ATLAS   |                 | THIRD-PARTY APIS |
|  - Users/Blogs   |                 | - Groq / Gemini  |
|  - Media/Planner |                 | - Pollinations   |
+------------------+                 +------------------+
```

---

## 2. Key Features

* **Multi-Agent Generation**: A 10-step progress-monitored generation workflow executing content research, structure drafting, copy writing, intro/conclusion reframing, humanization, SEO audits, readability metrics, and compliance checks.
* **Real-Time Progress Streams**: WebSockets push status messages, step updates, and percentage progress indicators to the UI.
* **Real Data AI Editor Assistant**: Editorial rewrite actions (*Improve Writing*, *Rewrite Hook*, *Expand Section*, *Humanize Style*) connected to Groq.
* **Dynamic SEO Audit**: Evaluates word counts, paragraph distribution, keyword density, and heading layouts on real generated content, generating dynamic recommendations.
* **Uniqueness & Plagiarism Scanner**: Computes originality indexes, AI writing probability percentages, and plagiarism risks via the Gemini 2.5 API.
* **Media Asset Management**: Dynamic cover image generator utilizing Pollinations AI with instant logging to the media grid database.
* **Editorial Calendar**: Dynamic planner to schedule content generation and launch.
* **GitHub Integration**: Exports blog posts with custom Front Matter headers straight to a Git branch.

---

## 3. Architecture

LexBlog AI follows a decoupled client-server architecture:

* **Client (Frontend)**: A Next.js Single Page Application using Next App Router. It connects to the FastAPI backend using standard HTTP fetch requests for CRUD operations and a WebSocket connection for long-running blog generation tasks. State is managed globally via Zustand.
* **Server (Backend)**: An asynchronous ASGI FastAPI server. It is structured into modular routers (Auth, Blogs, Dashboard, Media, Settings, Gemini) and interacts with MongoDB Atlas via the `pymongo` driver.

---

## 4. Frontend Stack

| Dependency | Version | Purpose |
| :--- | :--- | :--- |
| **Next.js** | `15.0.0` (App Router) | React Framework & routing |
| **React** | `19.0.0` | Component UI rendering |
| **TypeScript** | `5.7.x` | Type safety and autocompletion |
| **Zustand** | `5.0.x` | Global client store management |
| **TailwindCSS** | `4.2.0` | Rapid custom UI utility styling |
| **Lucide React** | `0.4xx` | Icon pack |
| **Sonner** | `latest` | Clean toast notifications |
| **shadcn/ui** | `latest` | Highly accessible components |

---

## 5. Backend Stack

| Dependency | Version | Purpose |
| :--- | :--- | :--- |
| **FastAPI** | `>=0.110.0` | High-performance ASGI Web API framework |
| **Uvicorn** | `>=0.27.0` | ASGI web server |
| **Pydantic** | `>=2.6.0` | Strict data validation and settings |
| **PyMongo** | `>=4.6.0` | MongoDB Atlas driver |
| **Aiohttp** | `>=3.9.0` | Asynchronous HTTP client calls |
| **Websockets** | `latest` | Real-time bi-directional pipeline |
| **Python-dotenv** | `>=1.0.1` | Environment configuration manager |
| **Python** | `3.10+` | Execution runtime environment |

---

## 6. Database Design

MongoDB Atlas acts as the persistent datastore. Below is the document structure for each collection:

### Users Collection (`users`)
Stores user profiles and password hashes:
```json
{
  "_id": "ObjectId",
  "email": "user@example.com",
  "password_hash": "str (hashed)",
  "first_name": "John",
  "last_name": "Doe",
  "createdAt": "ISODate"
}
```

### Blogs Collection (`blogs`)
Stores drafts and generation parameters:
```json
{
  "id": "blog-1719284203102",
  "title": "The Future of AI in Healthcare",
  "topic": "Healthcare AI",
  "createdAt": "YYYY-MM-DD",
  "wordCount": 850,
  "seoScore": 92,
  "status": "Published | Scheduled | Draft",
  "content": "Markdown text...",
  "user_id": "user@example.com",
  "creation_params": {
    "topic": "...",
    "keywords": ["AI", "Healthcare"],
    "target_audience": "...",
    "tone": "...",
    "jurisdiction": "...",
    "word_count": 750
  }
}
```

### Media Collection (`media`)
Stores AI generated cover images:
```json
{
  "id": "img-f2a89c9e",
  "topic": "Brief description of the prompt",
  "image_url": "https://image.pollinations.ai/prompt/...",
  "createdAt": "YYYY-MM-DD"
}
```

### Planner Events Collection (`planner_events`)
Stores calendar schedules:
```json
{
  "id": "evt-1719284240391",
  "title": "Publish Tech Blog Post",
  "date": "YYYY-MM-DD",
  "time": "HH:MM",
  "type": "draft | review | publish | social"
}
```

### Settings Collection (`settings`)
Stores site metrics and API integration configs:
```json
{
  "key": "user_settings_email@example.com",
  "available_credits": 125400,
  "organic_traffic": "128.4K",
  "ai_spend": 842,
  "seo_health": 92,
  "first_name": "John",
  "last_name": "Doe",
  "email": "admin@asmblog.ai",
  "active_plan": "Pro Marketer Plan",
  "monthly_quota": 200000,
  "github_token": "ghp_...",
  "github_repo": "username/repo-name",
  "github_branch": "main",
  "github_path": "content/posts/"
}
```

---

## 7. API Integrations

The system interfaces with multiple external APIs:
1. **Groq API**: Handles real-time content generation and AI Assistant rewriting actions. Models used: `llama-3.3-70b-versatile`.
2. **Google Gemini API**: Analyzes content quality, originality, plagiarism score, and provides structural improvement tips using `gemini-2.5-flash-lite`.
3. **Pollinations AI**: Free image generation API using customized editorial prompt templates.
4. **GitHub REST API**: Commits files directly using Base64 encoded file trees, allowing instant publishing to Jekyll/Hugo hosting sites.

---

## 8. Workflow/Process Flow

### Blog Generation Flow (WebSocket)
```
[User Form Submit]
        │
        ▼
[Connect WebSocket] ➔ Launches `run_blog_workflow` in backend
        │
        ├─➔ Step 1: Research Content (Groq Analysis)
        ├─➔ Step 2: Content Outline (Structure mapping)
        ├─➔ Step 3: Write Full Draft (Groq Generation)
        ├─➔ Step 4: Reframe Hook Introduction (Intro refinement)
        ├─➔ Step 5: Compose Conclusion (Review summary)
        ├─➔ Step 6: Humanize Content (Tone & cliché filter)
        ├─➔ Step 7: Local SEO Checker (Density, sentence length audit)
        ├─➔ Step 8: Compliance Check (Over-promotional flag filter)
        ├─➔ Step 9: Readability Metrics (Style analysis)
        │
        ▼
[Save to DB] ➔ Returns final blog payload & metadata to Zustand store
```

### Plagiarism & AI Probability Scan
```
[User clicks Scan] ➔ POST to `/api/gemini/analyze`
                         │
                         ▼
        [Query Gemini 2.5 API with content]
                         │
                         ▼
        [Parse JSON: original, human, and AI rates]
                         │
                         ▼
        [Update state & display breakdown sidebar]
```

---

## 9. Project Structure

```
lex-blog-ai-platform/
│
├── frontend/                   # Next.js SPA
│   ├── app/                    # Next App Router
│   │   ├── page.tsx            # App container (Dashboard, Writer, Settings tabs)
│   │   ├── globals.css         # Styling directives
│   │   └── layout.tsx          # HTML template
│   ├── components/             # Reusable UI elements
│   │   ├── blog-form.tsx       # Content writer parameters form
│   │   ├── blog-display.tsx    # Stream view and editor panel
│   │   ├── workflow-progress.tsx # WebSocket status tracker bar
│   │   └── ui/                 # shadcn accessibility library
│   ├── hooks/                  # React Hooks
│   │   └── useWebSocket.ts     # WS manager hook
│   ├── lib/                    # Core utilities
│   │   ├── store.ts            # Zustand Global State
│   │   ├── api.ts              # API helpers
│   │   └── utils.ts            # UI helper functions
│   ├── public/                 # Static public assets
│   ├── package.json            # Node configurations
│   ├── tsconfig.json           # TypeScript rules
│   └── next.config.mjs         # Next compiler overrides
│
├── backend/                    # FastAPI Server
│   ├── main.py                 # Core entry point (FastAPI init, CORS, registers routers)
│   ├── schemas.py              # Pydantic schema validation structures
│   ├── db_store.py             # PyMongo database wrappers
│   ├── api_clients.py          # Third-party client interfaces (Groq, Gemini, Local SEO)
│   ├── crew_workflow.py        # 10-step content generation engine
│   ├── routes/                 # Separated API routers
│   │   ├── __init__.py         # Package initializer
│   │   ├── auth.py             # User Register / Login
│   │   ├── blogs.py            # Workflow socket, CRUD, templates, AI Assistant edits
│   │   ├── dashboard.py        # Stats, refill credits
│   │   ├── media.py            # Assets, cover generator, events planner
│   │   ├── settings.py         # Profile & GitHub integrations
│   │   └── gemini.py           # Gemini analysis
│   ├── requirements.txt        # Backend dependencies
│   └── .env                    # Secret keys config
│
├── setup.sh                    # Automation setup shell script
├── .gitignore                  # Git global ignore rules
└── README.md                   # Global start document
```

---

## 10. Development Setup

### System Prerequisites
* **Node.js**: `v18+` or `v20+`
* **Python**: `3.10` or higher
* **MongoDB**: A running Atlas Cluster (connection URI required)

### Automated Setup
To install all package trees and set up environments on Unix/macOS:
```bash
chmod +x setup.sh
./setup.sh
```

### Manual Installation
If you prefer setting up the workspace manually:

#### 1. Setup Backend
```bash
cd backend
python -m venv venv

# Activate venv
# On Windows:
.\venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```
Copy `.env.example` to `.env` and fill in your keys:
```bash
cp .env.example .env
```

#### 2. Setup Frontend
```bash
cd ../frontend
npm install
```

### Running the Platform

#### Terminal 1: Launch Backend
```bash
cd backend
# Make sure venv is active
python main.py
```
*Backend runs at: `http://localhost:8000` (API Docs: `http://localhost:8000/docs`)*

#### Terminal 2: Launch Frontend
```bash
cd frontend
npm run dev
```
*Frontend runs at: `http://localhost:3000`*

---

## 11. Environment Variables

### Backend Configuration (`backend/.env`)
```ini
GROQ_API_KEY=gsk_your_groq_key_here
GROQ_MODEL=llama-3.3-70b-versatile
GEMINI_API_KEY=AIzaSy_your_gemini_key_here
FRONTEND_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/
MONGODB_DB_NAME=lex_blog_ai
```

### Frontend Configuration (`frontend/.env.example`)
```ini
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws/blog-workflow
```

---

## 12. Performance Metrics

| Operation | Latency | Optimization Mechanism |
| :--- | :--- | :--- |
| **API response (CRUD)** | `< 50ms` | MongoDB Indexing |
| **WebSocket Connection** | `< 200ms` | Direct ASGI WebSocket handler |
| **Cover Image Generation** | `~3 - 5s` | Pollinations AI CDN |
| **SEO Rule Checks** | `< 10ms` | Internal regex processing |
| **Gemini Analysis Scan** | `~2 - 4s` | Gemini 2.5 Flash Lite API |
| **Blog Generation (10 steps)** | `~1 - 3 mins` | Multi-step streaming, parallel execution |

---

## 13. Security Features

* **Secure API Key Handling**: Secrets are never exposed to the client; all calls to external models (Groq/Gemini) are proxied through the FastAPI backend.
* **CORS Restrictions**: Configured allowed origins strictly check inbound requests.
* **Request Validation**: Pydantic strictly validates client request payloads to prevent database injection or corrupted writes.
* **Password Security**: Passwords stored in MongoDB Atlas are securely hashed using cryptographic salts (SHA-256 fallback wrapper in `db_store.py`).

---

## 14. Future Enhancements

* [ ] **Subspace Workspaces**: Multi-tenant team folders for shared campaigns.
* [ ] **PDF & HTML Compiling**: Direct document generation with print templates.
* [ ] **Post Scheduling Engine**: Automatic backend cron worker to post queued blogs directly to WordPress/Dev.to.
* [ ] **Bulk Generator**: Bulk spreadsheet upload to queue 50+ drafts at once.
* [ ] **Custom Agent Fine-Tuning**: Allow editing agent system instructions from the UI.

---

## 15. Known Limitations

* **API Limits**: Free tiers of Groq and Gemini APIs are subject to Rate Limits (RPM/TPM).
* **Network Stability**: If a WebSocket drops mid-generation, progress is halted. It can be re-run safely.
* **Jekyll/Hugo Directory Structures**: Publishing to GitHub relies on the repository path already containing proper Jekyll folders.

---

## 16. Testing Strategy

### Automated Tests
Run backend test specs using pytest:
```bash
cd backend
pytest
```

Run frontend typechecking:
```bash
cd frontend
npx tsc --noEmit
```

### Manual Verification Checklist
1. **Auth Verification**: Register a new account, logout, and verify log-in succeeds.
2. **Workflow Verification**: Submit a blog generation request. Verify all 10 progress steps finish and content writes to screen.
3. **AI Editor Verification**: Highlight text or click *Rewrite Hook*. Check if the text changes to real LLM output.
4. **SEO suggestions**: Confirm recommendations update based on your blog post length and keywords.

---

## 17. Deployment Guide

### Backend Deployment (Railway / Render)
1. Link your Git repository.
2. Set CWD to `/backend`.
3. Set Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`.
4. Inject all Environment Variables.

### Frontend Deployment (Vercel)
1. Connect your repository.
2. Set root folder as `frontend`.
3. Build Command: `next build`.
4. Set env variables pointing to your deployed backend URL.

---

## 18. Cost Analysis

| Service | Price Tier | Projected Monthly Cost |
| :--- | :--- | :--- |
| **Groq API** | Free / Pay-as-you-go | `$0.00` |
| **Gemini 2.5 API** | Free Tier | `$0.00` |
| **MongoDB Atlas** | Free Shared Tier M0 | `$0.00` |
| **Vercel Hosting** | Hobby Tier | `$0.00` |
| **Railway (Backend)** | Starter Tier | `$5.00` |
| **Total** | | **`$5.00 / month`** |

---

## 19. Documentation Resources

* [FastAPI Documentation](https://fastapi.tiangolo.com/)
* [Next.js Documentation](https://nextjs.org/docs)
* [Groq Cloud Console](https://console.groq.com/)
* [Google Gemini API Guide](https://ai.google.dev/gemini-api/docs)
* [MongoDB PyMongo Guide](https://www.mongodb.com/docs/drivers/pymongo/)

---

## 20. Contributors

* Built with pair programming efforts of **Antigravity** (Google DeepMind Coding Agent) and the developers of LexBlog AI.

---

## 21. Changelog

### v1.1.0 (Restructured Workspace & Connected Real Data Assistant)
* **Architecture Restructuring**: Decoupled the project root by separating Next.js into `frontend/` and keeping FastAPI in `backend/`.
* **Automated Scripts Updated**: Relocated dependency installation commands inside `setup.sh` to run in subdirectories.
* **Connected AI Editor Assistant**: Wired frontend action clicks directly to a new `POST /api/blog/assistant` endpoint running live LLM instructions.
* **Dynamic SEO suggestions**: Hooked up the SEO Recommendations Panel to loop over dynamic feedback from `metadata.seo.recommendations`.

### v1.0.0 (Initial Release)
* Core 10-step WebSocket generator.
* Integrations with TextRazor, Groq, and LanguageTool.

---

## 22. Next Steps

1. Fill in your API keys in `backend/.env`.
2. Start the FastAPI server inside `backend/`.
3. Start the Next.js dev server inside `frontend/`.
4. Navigate to `http://localhost:3000` to begin generating content!
