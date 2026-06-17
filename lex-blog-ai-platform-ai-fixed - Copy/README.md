# LexBlog AI - AI-Powered Blog Generator

Generate high-quality, SEO-optimized blog posts using AI with a sophisticated multi-agent system powered by CrewAI and Groq.

## Features

- **AI-Powered Generation**: Uses Groq's fast LLM inference for quick content creation
- **Multi-Agent System**: CrewAI orchestrates 7 specialized agents (researcher, writer, SEO expert, grammar checker, fact checker, meta generator, and reviewer)
- **Real-Time Streaming**: WebSocket-based live progress updates with typing animations as content streams in
- **SEO Optimization**: Built-in SEO analysis and optimization using TextRazor API
- **Grammar & Style Checking**: Integration with LanguageTool for grammar verification
- **Fact Checking**: Validates accuracy of generated content
- **Metadata Generation**: Creates optimized meta titles, descriptions, and tags

## Architecture

### Frontend (Next.js)
- React 19 with TypeScript
- Zustand for state management
- TailwindCSS + shadcn/ui for styling
- WebSocket client for real-time updates
- Components:
  - `BlogForm`: Input form for blog parameters
  - `WorkflowProgress`: Real-time progress display
  - `BlogOutput`: Generated blog display with copy/download

### Backend (FastAPI + CrewAI)
- FastAPI for REST and WebSocket APIs
- CrewAI for multi-agent orchestration
- Groq LLM integration for fast inference
- Async/await for non-blocking operations
- Third-party API integrations (TextRazor, LanguageTool)

## Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- npm/pnpm/yarn

### 1. Backend Setup

```bash
# Navigate to project root (venv is created in root)
cd /vercel/share/v0-project

# The virtual environment should already be created
source venv/bin/activate

# Install Python dependencies (if not already done)
pip install fastapi uvicorn crewai python-dotenv aiohttp websockets groq textrazor language-tool-python pydantic

# Create .env file in backend directory
cp backend/.env backend/.env

# Add your API keys to backend/.env:
# GROQ_API_KEY=your_groq_api_key_here
# TEXTRAZOR_API_KEY=your_textrazor_api_key_here
```

### 2. Frontend Setup

```bash
# Install frontend dependencies
pnpm install
# or
npm install
```

### 3. Get API Keys

You'll need to obtain API keys from:

1. **Groq API** (Free tier available)
   - Visit: https://console.groq.com/
   - Create an account and get your API key
   - Set `GROQ_API_KEY` in backend/.env

2. **TextRazor API** (Free tier: 500 requests/day)
   - Visit: https://www.textrazor.com/
   - Get your API key
   - Set `TEXTRAZOR_API_KEY` in backend/.env

3. **LanguageTool** (Optional - has free API)
   - Visit: https://languagetoolplus.com/

## Running the Application

### Terminal 1: Start the Backend

```bash
cd /vercel/share/v0-project
source venv/bin/activate
cd backend
python main.py
```

The backend will start on `http://localhost:8000`

API Endpoints:
- `GET /health` - Health check
- `WebSocket /ws/blog-workflow` - Real-time blog generation
- `POST /api/blog/generate` - Alternative HTTP endpoint

### Terminal 2: Start the Frontend

```bash
cd /vercel/share/v0-project
pnpm dev
# or
npm run dev
```

The frontend will start on `http://localhost:3000`

## Usage

1. Open `http://localhost:3000` in your browser
2. Enter:
   - Blog topic (required)
   - Keywords (comma-separated, optional)
   - Target audience (optional)
   - Writing tone (professional, casual, academic, conversational)
3. Click "Generate Blog Post"
4. Watch the 7-step workflow in real-time:
   - Research Content
   - Write Blog Post
   - SEO Optimization
   - Grammar & Style Check
   - Fact Checking
   - Generate Metadata
   - Final Review
5. Copy or download your generated blog post

## Configuration

### Environment Variables

**Backend (.env)**
```
GROQ_API_KEY=your_key_here
TEXTRAZOR_API_KEY=your_key_here
LANGUAGETOOL_API_KEY=optional
FRONTEND_URL=http://localhost:3000
```

**Frontend**
- WebSocket URL: `ws://localhost:8000/ws/blog-workflow`
- Configured in `hooks/useWebSocket.ts`

## Project Structure

```
/vercel/share/v0-project/
├── app/
│   ├── layout.tsx          # Root layout with metadata
│   ├── page.tsx            # Main page
│   └── globals.css         # Global styles
├── components/
│   ├── blog-form.tsx       # Blog creation form
│   ├── workflow-progress.tsx # Progress display
│   └── blog-output.tsx     # Generated blog display
├── hooks/
│   └── useWebSocket.ts     # WebSocket connection hook
├── lib/
│   └── store.ts            # Zustand store for state
├── backend/
│   ├── main.py             # FastAPI app
│   ├── crew_workflow.py    # CrewAI workflow
│   └── .env.example        # Environment template
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.mjs
└── README.md
```

## Workflow Details

### 7-Step Blog Generation Process

1. **Research Content** - Agent researches topic and keywords
2. **Write Blog Post** - Agent writes engaging content
3. **SEO Optimization** - TextRazor analysis and optimization
4. **Grammar & Style Check** - LanguageTool verification
5. **Fact Checking** - Validates accuracy of claims
6. **Generate Metadata** - Creates meta title, description, tags
7. **Final Review** - Quality assurance and final polish

Each step builds on previous outputs for a cohesive, high-quality result.

## Development

### Adding New Features

1. **New Agents**: Add to `crew_workflow.py`
2. **New Components**: Create in `components/`
3. **State Changes**: Update `lib/store.ts`
4. **API Integration**: Update `backend/main.py` or `crew_workflow.py`

### Testing

- Backend: Use FastAPI's built-in `/docs` Swagger UI at `http://localhost:8000/docs`
- Frontend: Use React Developer Tools browser extension

## Troubleshooting

### WebSocket Connection Error
- Ensure backend is running on port 8000
- Check `FRONTEND_URL` in backend/.env
- Clear browser cache and reload

### Missing API Keys
- Verify .env file exists in backend directory
- Check all required keys are set
- Restart backend after updating .env

### Groq API Errors
- Verify API key is correct
- Check Groq API status page
- Ensure you have available API credits

### TextRazor Integration Issues
- Verify API key and rate limits
- Check internet connection
- Consider fallback to mock data for testing

## Future Enhancements

- Database integration (Supabase) for storing generated blogs
- User authentication and blog history
- Template selection for different blog styles
- Bulk blog generation
- Analytics dashboard
- Custom agent configuration
- Export to multiple formats (Markdown, HTML, PDF)

## License

Created with v0 and Vercel.

## Support

For issues and questions:
- Check the troubleshooting section above
- Review backend logs for errors
- Check browser console for frontend errors
- Verify all API keys and connections
