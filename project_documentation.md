# ASMBlog AI - Software Design Document (SDD)

## 1. Project Overview

**ASMBlog AI** is a state-of-the-art, enterprise-ready AI Blog Generator platform designed to produce high-quality, SEO-optimized blog content. Leveraging a powerful **Multi-Agent System (CrewAI)** combined with modern LLMs (Google Gemini), the platform autonomously conducts keyword research, outlines content structures, drafts articles, and performs plagiarism checks. The web application features a rich, responsive dashboard built on **Next.js 15+** and a high-performance **FastAPI** backend supporting real-time text streaming.

---

## 2. Key Features

- **Multi-Agent AI Workflow**: Uses CrewAI to assign specialized roles (SEO Analyst, Content Writer, Editor) to generate accurate, high-ranking content.
- **Real-Time Streaming Generation**: Watch the blog post generate live using Server-Sent Events (SSE).
- **SEO & Plagiarism Analysis**: Built-in keyword volume analysis, content scoring, and plagiarism risk assessment.
- **Publishing Integrations**: Direct publishing capabilities to GitHub (Markdown), WordPress, and Blogger.
- **Team & Workspace Management**: Role-Based Access Control (RBAC) supporting Super Admins, Admins, Editors, and Users.
- **Media & Asset Library**: AI-generated cover images and automated media management.
- **Premium UI/UX**: Dark mode, micro-animations (Framer Motion), and accessible components (Radix UI).

---

## 3. System Architecture

The application follows a decoupled client-server architecture with real-time bidirectional communication.

```text
+---------------------+        HTTP / REST        +-----------------------+
|                     |     <-------------->      |                       |
|   Frontend Client   |                           |    FastAPI Backend    |
|   (Next.js / React) |      Server-Sent Events   |    (Python / Uvicorn) |
|                     |     <----------------     |                       |
+--------+------------+                           +-----------+-----------+
         |                                                    |
         |                                                    |
+--------v------------+                           +-----------v-----------+
|                     |                           |   CrewAI Engine &     |
|   Zustand Store     |                           |   LLM Integrations    |
|   (State Management)|                           |   (Gemini, etc.)      |
+---------------------+                           +-----------+-----------+
                                                              |
                                                  +-----------v-----------+
                                                  |   MongoDB / JSON DB   |
                                                  |   (Data Persistence)  |
                                                  +-----------------------+
```

---

## 4. Tech Stack

### Frontend Stack
| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router), React 19 | Core UI rendering and routing. |
| **Styling** | Tailwind CSS v4, PostCSS | Utility-first styling. |
| **Components** | Radix UI, Lucide React | Accessible headless components and iconography. |
| **Animations** | Framer Motion | Fluid micro-animations and transitions. |
| **State Mgt.** | Zustand | Global state (blog drafts, user sessions). |
| **Forms** | React Hook Form, Zod | Form validation and typed schemas. |

### Backend Stack
| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | FastAPI, Uvicorn | High-speed asynchronous Python REST API. |
| **AI Orchestration** | CrewAI | Multi-agent workflow coordination. |
| **LLM Provider** | Google Gemini API / OpenAI | Core text and logic generation. |
| **Database** | PyMongo, Local JSON | Data persistence for blogs, media, templates. |
| **Async Requests** | AIOHTTP | Non-blocking external HTTP requests. |

---

## 5. Database Design

The system currently supports local JSON persistence (for rapid development) with structured migration paths to MongoDB.

### `blogs` Collection Example
```json
{
  "id": "blog-1718023451",
  "title": "The Future of Cybersecurity in 2026",
  "topic": "cybersecurity trends",
  "createdAt": "2026-06-30T10:00:00Z",
  "wordCount": 1250,
  "seoScore": 92,
  "status": "Draft",
  "content": "# The Future of Cybersecurity\n\nAs we look toward 2026...",
  "authorId": "admin@asmblog.ai"
}
```

### `users` Collection Example
```json
{
  "email": "admin@asmblog.ai",
  "firstName": "John",
  "lastName": "Doe",
  "role": "SUPER_ADMIN",
  "activePlan": "Pro Marketer Plan",
  "monthlyQuota": 200000,
  "creditsUsed": 45000
}
```

---

## 6. API Integrations

- **LLM APIs**: Google Gemini (primary generation and analysis).
- **CMS Integrations**: 
  - WordPress REST API (`/wp-json/wp/v2/posts`)
  - Blogger API (Google OAuth2)
- **VCS Integration**: GitHub REST API (direct commit to repositories for Markdown-based static site generators).
- **Image Generation**: Integrated image generation endpoints for blog cover photos.

---

## 7. Workflow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant FastAPI
    participant CrewAI
    
    User->>Frontend: Submits Blog Topic & Keywords
    Frontend->>FastAPI: POST /api/blog/generate
    FastAPI->>CrewAI: Initialize SEO & Writer Agents
    CrewAI-->>FastAPI: Yield Streaming Text Chunks
    FastAPI-->>Frontend: SSE Stream (text/event-stream)
    Frontend-->>User: Live Render Markdown
    CrewAI->>FastAPI: Finalize Output
    FastAPI->>Frontend: Generation Complete Event
    User->>Frontend: Clicks Publish to GitHub
    Frontend->>FastAPI: POST /api/settings/github
    FastAPI-->>Frontend: Success (Commit Created)
```

---

## 8. Project Folder Structure

```text
lex-blog-ai-platform/
├── frontend/                 # Next.js Application
│   ├── app/                  # App Router (Pages, Layouts)
│   ├── components/           # Reusable UI Components
│   │   ├── auth/             # Authentication UI
│   │   └── ui/               # Radix/Tailwind Base Components
│   ├── hooks/                # Custom React Hooks
│   ├── lib/                  # Utilities (Zustand store, auth logic)
│   ├── public/               # Static Assets
│   └── package.json          # Frontend Dependencies
└── backend/                  # FastAPI Application
    ├── routes/               # API Endpoints (Auth, Blogs, Generator)
    ├── api_clients.py        # External API Wrappers
    ├── crew_workflow.py      # CrewAI Agent Definitions
    ├── db_store.py           # Database Interface (JSON/MongoDB)
    ├── main.py               # FastAPI Application Entrypoint
    ├── schemas.py            # Pydantic Data Models
    └── requirements.txt      # Python Dependencies
```

---

## 9. Installation & Setup

### Prerequisites
- Node.js (v18+ recommended)
- Python (v3.10+)
- npm or pnpm

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py
```
*Backend runs on `http://localhost:8000`*

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:3000`*

---

## 10. Environment Variables

### Backend (`backend/.env`)
```env
GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=your_openai_api_key_if_used
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/asmblog
JWT_SECRET=your_secure_jwt_secret
```

### Frontend (`frontend/.env.local`)
```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id
```

---

## 11. Performance Metrics

- **First Contentful Paint (FCP)**: < 1.2s (Next.js SSR)
- **Time to Interactive (TTI)**: < 1.8s
- **Streaming Latency**: ~300ms Time-To-First-Token (TTFT) via SSE.
- **Lighthouse Score**: Aiming for 95+ in Performance, Accessibility, and SEO.

---

## 12. Security Features

- **Authentication**: JWT-based session management (migrating from temporary client-side shim).
- **Authorization**: Strict RBAC enforcing tab/page and API endpoint access levels.
- **Data Sanitization**: Pydantic models validate all incoming API payloads. React automatically escapes injected strings to prevent XSS.
- **Rate Limiting**: Throttling applied to expensive LLM generation endpoints to prevent API abuse.

---

## 13. Future Enhancements

- **Social Media Distribution**: Auto-generate Twitter threads and LinkedIn posts from the final blog.
- **Advanced Multi-Modal Agents**: Agents capable of generating internal diagrams and charts autonomously.
- **Custom Agent Tuning**: Allow users to upload brand voice documents to fine-tune the LLM output.
- **Full Database Migration**: Complete migration from `blogs.json` to MongoDB for high concurrency.

---

## 14. Known Limitations

- **Streaming Interruption**: If the user closes the browser during a generation, the SSE connection drops, and the backend process may terminate before saving the draft.
- **Token Limits**: Very long articles may hit the context window limit of the underlying LLM provider.
- **Local JSON DB**: High concurrency writes during local development (using JSON storage) may result in data lock issues.

---

## 15. Testing Strategy

- **Frontend**: 
  - Unit tests for utility functions (`date-fns` wrappers, markdown parsers) using Vitest.
  - Component testing utilizing React Testing Library.
- **Backend**:
  - API endpoint testing utilizing `pytest` and FastAPI's `TestClient`.
  - Mocking LLM responses to ensure workflow stability without consuming API credits.

---

## 16. Deployment Guide

- **Frontend (Vercel)**:
  1. Connect GitHub repository to Vercel.
  2. Set Framework Preset to Next.js.
  3. Add `NEXT_PUBLIC_BACKEND_URL`.
  4. Deploy.

- **Backend (Render / AWS ECS)**:
  1. Containerize the FastAPI application using Docker.
  2. Deploy image to a container registry.
  3. Set environment variables securely (Secret Manager).
  4. Ensure Uvicorn is configured with multiple workers (e.g., `uvicorn main:app --workers 4`).

---

## 17. Cost Analysis

- **LLM API Usage**: ~ $0.005 to $0.01 per full article generation (using highly optimized prompts on Gemini 1.5 Flash/Pro).
- **Hosting**:
  - Frontend: Vercel (Free tier initially, $20/mo Pro).
  - Backend: Render ($7/mo standard instance) or AWS EC2 ($10-$15/mo).
- **Database**: MongoDB Atlas (Free tier initially, scales to $9/mo Serverless).

---

## 18. Documentation Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [CrewAI Documentation](https://docs.crewai.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

---

## 19. Contributors

- **Lead Developer**: The ASMBlog Team
- **AI Integration Architect**: ASM Engineering
- **UI/UX Designer**: (Internal)

---

## 20. Changelog

- **v0.1.0** - Initial structural setup, Next.js routing, and FastAPI scaffold.
- **v0.2.0** - Integrated CrewAI and established SSE streaming connection.
- **v0.3.0** - UI Polish, added Framer Motion animations, Radix UI components.
- **v0.3.1** - Fixed frontend hydration fatal errors by configuring `suppressHydrationWarning`.

---

## 21. Next Steps

1. Swap temporary frontend authentication shim with complete JWT backend integration.
2. Finalize MongoDB connection pool logic in `db_store.py`.
3. Implement webhooks for WordPress publishing status verification.
4. Setup CI/CD pipelines via GitHub Actions.
