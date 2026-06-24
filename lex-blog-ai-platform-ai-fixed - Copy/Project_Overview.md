# ASMBlog AI Platform — Project Overview

> **Last Updated:** June 2026
> **Status:** Active Development
> **Version:** 0.1.0

---

## 1. Project Summary

**ASMBlog AI** is a full-stack, enterprise-grade AI-powered blog generation and content management platform. It allows users to generate SEO-optimized blog posts using a multi-agent AI workflow (powered by Groq's LLaMA 3.3 70B model), manage a database of generated blogs, perform keyword research, manage media assets, and integrate with external publishing platforms like GitHub.

The platform is built with a **Next.js 16 (React 19) frontend** and a **Python FastAPI backend**, connected via REST API and WebSocket. Blog data is persisted in **MongoDB Atlas** with a local JSON file fallback.

---

## 2. Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| Next.js | 16.2.6 | React framework with App Router |
| React | 19 | UI library |
| TypeScript | 5.7.3 | Type safety |
| Tailwind CSS | 4.2.0 | Utility-first styling |
| Zustand | 5.0.13 | Global state management |
| Recharts | 2.15.0 | Chart/graph library |
| Lucide React | 0.564.0 | Icon library |
| Outfit (Google Fonts) | — | Primary typeface (loaded via `next/font`) |
| Sonner | 1.7.1 | Toast notifications |
| Radix UI | Various | Accessible headless UI components |
| Date-fns | 4.1.0 | Date formatting utilities |
| Vercel Analytics | 1.6.1 | Production analytics |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| Python | 3.10+ | Backend runtime |
| FastAPI | Latest | REST API + WebSocket server |
| Uvicorn | Latest | ASGI server |
| Groq API (LLaMA 3.3 70B) | — | Primary AI content generation |
| Gemini 2.5 Flash Lite | — | Blog originality / plagiarism scan |
| MongoDB Atlas (PyMongo) | — | Primary cloud database |
| Aiohttp | — | Async HTTP client (Groq, Gemini, GitHub API) |
| Pydantic | — | Request/response data validation |
| Python-dotenv | — | Environment variable management |
| Pollinations.ai | — | AI cover image generation (free API) |

---

## 3. Folder Structure

```
LEX-BLOG-AI-PLATFORM-AI-FIXED - COPY/
├── .env.example                  # Example environment configuration
├── .gitignore
├── AI_SETUP_README.md
├── DEPLOYMENT.md
├── FILES_CREATED.md
├── next.config.mjs               # Next.js configuration
├── next-env.d.ts
├── package.json                  # NPM dependencies and scripts
├── pnpm-lock.yaml
├── postcss.config.mjs
├── Project_Overview.md           ← THIS FILE
├── PROJECT_SUMMARY.md
├── README.md
├── setup.sh
├── STARTUP_GUIDE.md
├── TESTING.md
├── tsconfig.json
│
├── app/                          # Next.js App Router directory
│   ├── globals.css               # Global Tailwind CSS styles
│   ├── layout.tsx                # Root layout (Outfit font, metadata, Analytics)
│   └── page.tsx                  # Main application (single-page SPA, 3600+ lines)
│
├── backend/                      # Python FastAPI backend
│   ├── .env                      # Environment secrets (API keys, MongoDB URI)
│   ├── api_clients.py            # GroqClient, GeminiClient, AnalysisService
│   ├── blogs.json                # Local fallback blog database (JSON)
│   ├── crew_workflow.py          # Multi-agent blog generation workflow
│   ├── db_store.py               # Database layer (MongoDB Atlas + local JSON)
│   ├── main.py                   # FastAPI app entry point + all API routes
│   ├── media.json                # Local fallback media library
│   ├── planner.json              # Local fallback content planner events
│   ├── requirements.txt          # Python dependencies
│   ├── settings.json             # Local fallback settings
│   └── venv/                     # Python virtual environment
│
├── components/                   # Reusable React components
│   ├── blog-display.tsx          # Rich blog post viewer + SEO/plagiarism panels
│   ├── blog-form.tsx             # AI Writer form (topic, tone, keywords, etc.)
│   ├── blog-library.tsx          # Saved blogs library component
│   ├── blog-output.tsx           # Blog output preview wrapper
│   ├── streaming-text.tsx        # Animated streaming text component
│   ├── theme-provider.tsx        # next-themes provider wrapper
│   ├── workflow-progress.tsx     # Real-time multi-step progress tracker
│   └── ui/                       # Radix UI + shadcn/ui base components
│
├── hooks/                        # Custom React hooks
├── lib/
│   ├── api.ts                    # API base URL helper
│   ├── store.ts                  # Zustand global blog store (workflow state)
│   └── utils.ts                  # cn() Tailwind class merge utility
│
├── public/                       # Static assets (logo.png, favicons, etc.)
├── styles/                       # Additional stylesheets
└── .next/                        # Next.js build output (generated)
```

---

## 4. Application Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js 16 / React 19)              │
│                                                                   │
│  app/page.tsx (Single Page Application)                          │
│  ┌─────────────┐  ┌──────────────────────────────────────────┐  │
│  │  Sidebar    │  │            Main Content Area              │  │
│  │  Navigation │  │  ┌─────────┐ ┌──────────┐ ┌──────────┐  │  │
│  │  (tabs)     │  │  │Dashboard│ │ AI Writer│ │ Blogs DB │  │  │
│  │             │  │  └─────────┘ └──────────┘ └──────────┘  │  │
│  │  Zustand    │  │  ┌─────────┐ ┌──────────┐ ┌──────────┐  │  │
│  │  Store      │  │  │Keywords │ │ Media    │ │Settings  │  │  │
│  │  (state)    │  │  └─────────┘ └──────────┘ └──────────┘  │  │
│  └─────────────┘  └──────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ REST API / WebSocket
                             │ (http://localhost:8000)
┌────────────────────────────▼────────────────────────────────────┐
│                   BACKEND (Python FastAPI)                        │
│                                                                   │
│  main.py (FastAPI App + API Endpoints)                           │
│  ┌────────────────┐  ┌─────────────────┐  ┌──────────────────┐  │
│  │  crew_workflow │  │  api_clients.py  │  │  db_store.py     │  │
│  │  (AI Pipeline) │  │  (GroqClient     │  │  (MongoDB Atlas) │  │
│  │  9 AI Steps    │  │   GeminiClient   │  │  + JSON fallback │  │
│  │                │  │   AnalysisService│  │                  │  │
│  └────────────────┘  └─────────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          ▼                  ▼                   ▼
   Groq API           MongoDB Atlas        Pollinations.ai
 (LLaMA 3.3 70B)   (Cloud Database)      (Image Generation)
 (Gemini 2.5 Flash)
```

---

## 5. Environment Configuration

Located at: `backend/.env`

```env
GROQ_API_KEY=<your_groq_api_key>
GROQ_MODEL=llama-3.3-70b-versatile
GEMINI_API_KEY=<your_gemini_api_key>
FRONTEND_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxx.mongodb.net/
MONGODB_DB_NAME=lex_blog_ai
```

Frontend environment: `NEXT_PUBLIC_BACKEND_URL` (defaults to `http://localhost:8000`)

---

## 6. Backend API Routes

All routes are defined in `backend/main.py`.

### Core

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check root |
| GET | `/health` | Backend health + Groq config status |

### Blog Generation

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/blog/generate` | HTTP-based blog generation (all 9 steps, returns on completion) |
| POST | `/generate-blog` | Alias for `/api/blog/generate` |
| WS | `/ws/blog-workflow` | **WebSocket** — Real-time streaming of 9-step AI workflow |

### Blog Database (CRUD)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/blogs` | List all saved blogs |
| POST | `/api/blogs` | Save or update a blog |
| DELETE | `/api/blogs/{blog_id}` | Delete a blog by ID |

### Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Dashboard metrics: blog count, avg SEO score, recent activity |
| POST | `/api/dashboard/refill` | Refill available credits |

### Keyword Research

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/keywords/research?query=` | AI-powered keyword research (returns 50 keywords with volume/KD) |

### Media Library

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/media` | Fetch all media/cover images |
| GET | `/api/image/generate?prompt=` | Generate AI cover image via Pollinations.ai |

### Content Planner

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/planner/events` | Get scheduled content events |
| POST | `/api/planner/events` | Add a new content schedule event |

### Templates

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/templates` | Get list of 6 blog writing templates |

### Settings & Integrations

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/settings/profile` | Get user profile settings |
| POST | `/api/settings/profile` | Save user profile settings |
| GET | `/api/settings/github` | Get GitHub integration settings |
| POST | `/api/settings/github` | Save GitHub integration settings |
| POST | `/api/blogs/publish/github` | Publish a blog as Markdown to a GitHub repository |

### Gemini Analysis

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/gemini/analyze` | Analyze blog content (AI probability, plagiarism risk, SEO score) |
| GET | `/api/gemini/test` | Test Gemini connection |

---

## 7. Frontend Navigation & Tabs

The app uses a **single-page architecture** with tab-based navigation managed via `useState<activeTab>`. The sidebar contains:

### Sidebar Sections

```
MAIN
  ├── Dashboard          (activeTab: 'dashboard')
  └── AI Writer          (activeTab: 'writer')

MARKETING
  ├── Templates          (activeTab: 'templates')
  ├── Keyword Research   (activeTab: 'keywords')
  └── Blogs Database     (activeTab: 'blogs')

WORKSPACE
  ├── Media Library      (activeTab: 'media')
  ├── Integrations       (activeTab: 'integrations')
  ├── Deep Analytics     (activeTab: 'analytics')
  └── Settings & Profile (activeTab: 'settings')
```

---

## 8. Tab-by-Tab Feature Breakdown

### 📊 Dashboard (`activeTab: 'dashboard'`)
- **Stats Cards**: Total Blogs Live (with mini SVG sparkline), Average SEO Score (with mini SVG sparkline)
- **Total Blogs Live Progression Chart**: SVG line graph showing cumulative blog count over time. Time range selector: `1D | 7D | 30D | 90D`
- **Recent Activity Feed**: Chronological log of blog generations and image generations. Filter: `1D | 7D | 30D | ALL`
- All data sourced from **real backend API** (`/api/dashboard/stats`, `/api/blogs`)

### ✍️ AI Writer (`activeTab: 'writer'`)
- **Input Form** (`components/blog-form.tsx`): Topic, keywords (comma-separated), target audience, tone, word count, author name/website, writing instructions
- **Real-time WebSocket Workflow** (`/ws/blog-workflow`): 9-step streaming progress with `components/workflow-progress.tsx`
- **9 AI Steps**:
  1. Generate Titles
  2. Create Blog Structure
  3. Write Blog Post
  4. Reframe Introduction
  5. Reframe Conclusion
  6. Humanize Blog
  7. SEO Analyzer
  8. Content Compliance Check
  9. Readability Check
- **Blog Output** (`components/blog-display.tsx`): Full rendered Markdown, SEO panel, Readability panel, AI/Originality Analysis, Plagiarism Scanner, Copy/Download buttons, Publish to GitHub button

### 📋 Templates (`activeTab: 'templates'`)
- 6 built-in templates: Complete Guide, News & Trends Alert, How-To Explainer, FAQ Guide, Product Review, Listicle Article
- Clicking "Use Template" pre-fills the AI Writer form

### 🔍 Keyword Research (`activeTab: 'keywords'`)
- Input a seed keyword → AI generates **50 related SEO keywords**
- Each result shows: Keyword phrase, Search Volume (e.g., "12.5K"), Keyword Difficulty (KD 0–100) with color-coded badge
- Trending keywords: Click to auto-search (SaaS, AI Content, Legal Tech, etc.)
- Uses Groq LLaMA for generation; falls back to programmatic keyword list if API fails

### 🗄️ Blogs Database (`activeTab: 'blogs'`)
- Lists all saved blogs with: Title, Topic, Date, Word Count, SEO Score, Status badge
- **Date Filter**: All | Today | Yesterday | Last 7 Days | Last 30 Days | Custom Date Range
- **Pagination**: 10 blogs per page with Previous/Next controls and page indicator
- **Actions per row**:
  - 👁️ View — Opens blog content overlay
  - ✏️ Edit — Opens full edit modal (title, content, status)
  - 🗑️ Delete — Deletes with backend confirmation, refreshes list
- Edit modal saves back to backend via `POST /api/blogs`

### 🖼️ Media Library (`activeTab: 'media'`)
- Displays all AI-generated cover images as a responsive grid
- Generate new cover image: Enter prompt → Pollinations.ai → saved to DB

### 🔗 Integrations (`activeTab: 'integrations'`)
- **GitHub Integration**: Configure PAT token, repository, branch, and file path. Publish blog posts as Markdown files with Jekyll/Hugo front matter
- **WordPress Integration** (UI only, no backend): Configure WP REST API endpoint
- **Blogger** (status display only)

### 📈 Deep Analytics (`activeTab: 'analytics'`)
- Detailed SEO performance breakdown
- Blog generation trend charts
- Content quality metrics

### ⚙️ Settings & Profile (`activeTab: 'settings'`)
- **Profile Settings**: First name, last name, email
- **Plan Management**: View and change subscription plan (modal)
- **Integrations**: GitHub PAT configuration

---

## 9. Key State Management

State is managed at two levels:

### Zustand Store (`lib/store.ts`) — Blog Generation Workflow
| State | Type | Purpose |
|---|---|---|
| `isGenerating` | `boolean` | Blog generation in progress |
| `steps` | `WorkflowStep[]` | Array of 9 agent step statuses |
| `currentStep` | `number` | Active step number |
| `finalBlog` | `string \| null` | Final generated blog content |
| `titles` | `string \| null` | Generated blog title suggestions |
| `metadata` | `BlogMetadata \| null` | SEO, compliance, readability results |
| `plagiarismScore` | `number` | Gemini plagiarism risk score |
| `plagiarismMatches` | `string[]` | Flagged phrases |

### Local React State (`app/page.tsx`)
| State | Type | Purpose |
|---|---|---|
| `activeTab` | `string` | Current navigation tab |
| `blogs` | `BlogItem[]` | All blogs from backend |
| `stats` | `object` | Dashboard metrics |
| `keywordResults` | `KeywordItem[]` | Keyword research results |
| `media` | `MediaItem[]` | Media library items |
| `editingBlog` | `BlogItem \| null` | Blog being edited in overlay |
| `blogDateFilter` | `string` | Active date filter for blogs table |
| `blogPage` | `number` | Current blog table page (pagination) |
| `filteredBlogs` | `BlogItem[]` | Date-filtered blogs (memoized) |
| `paginatedBlogs` | `BlogItem[]` | Paginated slice of filteredBlogs |
| `chartData` | `object` | SVG chart data (memoized, time-range aware) |
| `activityFilter` | `string` | 1D / 7D / 30D / ALL for recent activity |

---

## 10. Database Layer (`backend/db_store.py`)

### Strategy: MongoDB Atlas Primary, JSON Files Fallback
- If `MONGODB_URI` is configured and reachable → all operations use MongoDB
- If MongoDB is unavailable → reads/writes use local JSON files
- **Auto-migration**: On startup, if MongoDB is empty, local JSON data is migrated to Atlas

### Collections (MongoDB)
| Collection | Description |
|---|---|
| `blogs` | All generated/saved blog documents |
| `media` | AI cover image metadata |
| `planner` | Content schedule events |
| `settings` | User profile and configuration |

### Blog Document Schema
```json
{
  "id": "blog-<timestamp_ms>",
  "title": "Blog title string",
  "topic": "Topic / jurisdiction",
  "createdAt": "YYYY-MM-DD",
  "wordCount": 1500,
  "seoScore": 88,
  "status": "Published | Scheduled | Draft",
  "content": "Full markdown content..."
}
```

---

## 11. AI Workflow Pipeline (`backend/crew_workflow.py`)

The blog generation workflow runs 9 sequential AI steps using the Groq API:

```
Step 1: Generate Titles        → 3 SEO-friendly title options
Step 2: Create Blog Structure  → Introduction, 5 headings, conclusion outline
Step 3: Write Blog Post        → Full draft (~word_count words)
Step 4: Reframe Introduction   → Polished 80-100 word introduction
Step 5: Reframe Conclusion     → Polished 60-80 word conclusion
Step 6: Humanize Blog          → Final combined, polished article
Step 7: SEO Analyzer           → SEO score, keyword density, meta title/slug
Step 8: Content Compliance     → Check for banned promotional phrases
Step 9: Readability Check      → Score based on average sentence length
```

**Fallback**: If `GROQ_API_KEY` is not configured, `api_clients.py` returns structured mock responses.

---

## 12. Key Frontend Components

### `components/blog-form.tsx`
- All writer form inputs: topic, keywords, tone, audience, word count, author
- Handles WebSocket connection to `/ws/blog-workflow`
- Emits workflow steps to Zustand store in real-time

### `components/blog-display.tsx`
- Renders the final generated blog in formatted Markdown
- Shows SEO metrics panel (score, word count, keyword density)
- Shows Compliance panel, Readability panel
- Shows AI Analysis: content score, AI probability, originality score
- **Plagiarism Scanner**: Triggers Gemini API analysis on demand
- **Publish to GitHub** button
- **Copy / Download** blog actions

### `components/workflow-progress.tsx`
- Animated progress tracker for the 9 workflow steps
- Shows step name, progress percentage, and status icon per step

### `app/page.tsx` (inline rendering)
- Dashboard tab: stats cards, SVG charts (built without Recharts), recent activity
- All other tabs rendered inline with conditional `activeTab === '...'` checks

---

## 13. How to Run the Project

### Prerequisites
- Node.js 18+
- Python 3.10+
- MongoDB Atlas account (or local MongoDB)
- Groq API key (from [console.groq.com](https://console.groq.com))
- Gemini API key (optional, for plagiarism scan)

### Backend Setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
# Edit .env with your API keys
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Setup
```bash
# From project root
npm install
# Create .env.local if needed:
# NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
npm run dev
```

App runs at: **http://localhost:3000**
Backend API: **http://localhost:8000**
API Docs (Swagger): **http://localhost:8000/docs**

---

## 14. Important Implementation Notes

### Hydration Fix
- All date-dependent rendering (e.g. `Date.now()`, `new Date()`) is wrapped in a `mounted` state check to prevent React hydration mismatches between SSR and client.

### Blog ID Format
- Auto-generated blogs use the format `blog-<unix_timestamp_ms>` (e.g., `blog-1719132000000`)
- This allows accurate timestamp extraction for graph sorting and activity timeline

### Keyword Research Fallback
- If Groq fails to return valid JSON for keywords, a programmatic fallback generates exactly 50 keywords using suffix combinations

### Content Planner (Removed from UI)
- The backend still supports `/api/planner/events` but the sidebar link was removed per user request
- The data model and API remain intact for future use

### Team Management (Removed from UI)
- The sidebar Team Management link was removed per user request. The UI state for team members exists in local React state but is not shown.

### Blog Database Edit
- The `save_blog` function in `db_store.py` uses `upsert=True` for MongoDB, and index-based replacement for JSON fallback. This ensures edits update in place rather than creating duplicates.

### CORS Configuration
- Backend allows requests from: `localhost:3000`, `127.0.0.1:3000`, `192.168.1.23:3000`
- Credentials: disabled (simple requests only)

---

## 15. File Reference Quick Index

| File | Lines | Role |
|---|---|---|
| `app/page.tsx` | ~3,613 | Entire frontend SPA (state, API calls, all tab renders) |
| `app/layout.tsx` | 33 | Next.js root layout, Outfit font, metadata |
| `app/globals.css` | ~100 | Global CSS variables and Tailwind base |
| `backend/main.py` | 626 | FastAPI entry point + all REST API/WebSocket routes |
| `backend/crew_workflow.py` | 252 | 9-step AI blog generation pipeline |
| `backend/api_clients.py` | 419 | GroqClient, GeminiClient, AnalysisService |
| `backend/db_store.py` | 346 | MongoDB Atlas + JSON file data layer |
| `lib/store.ts` | 212 | Zustand state for blog generation workflow |
| `components/blog-display.tsx` | ~1,200 | Blog viewer with all analysis panels |
| `components/blog-form.tsx` | ~400 | AI Writer form + WebSocket workflow trigger |
| `components/workflow-progress.tsx` | ~100 | Animated 9-step progress tracker |

---

## 16. Recent Changes & History

| Change | Description |
|---|---|
| Dashboard Revamp | Removed organic traffic, enterprise plan, available credits, AI spend cards. Added real-data Total Blogs Live and Average SEO Score cards with mini sparklines. |
| Real-data Charts | Dashboard graph is built from actual blog timestamps/SEO scores — no dummy data |
| Activity Filter | Added `1D` option to Recent Activity filter (1D / 7D / 30D / ALL) |
| Outfit Font | Applied globally across entire platform via `next/font` |
| Keyword Research | Upgraded to return exactly 50 keywords with fallback to programmatic generation |
| Content Planner | Removed from sidebar navigation |
| Team Management | Removed from sidebar navigation |
| Blog Database Edit | Added Edit button and overlay modal for each blog row |
| Blog Database Pagination | 10 blogs per page with Previous/Next controls |
| Blog Database Date Filter | Filter by Today / Yesterday / 7D / 30D / Custom date range |
| Blog Delete Fix | Fixed `save_blog` not allowing edits due to counter increment logic |
| Search Blogs | Removed search bar from top header |
| Hydration Error Fix | Fixed SSR/client mismatch using `mounted` state guard |
