# LexBlog AI - Quick Start Guide

Get LexBlog AI up and running in minutes!

## Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- npm, pnpm, or yarn
- Groq API key (free)
- TextRazor API key (free tier available)

## Step 1: Get API Keys (5 minutes)

### Groq API Key
1. Go to https://console.groq.com/
2. Sign up for a free account
3. Create an API key in the settings
4. Copy your `GROQ_API_KEY`

### TextRazor API Key
1. Go to https://www.textrazor.com/
2. Sign up for a free account (500 requests/day)
3. Get your API key from the dashboard
4. Copy your `TEXTRAZOR_API_KEY`

## Step 2: Setup Environment

### Option A: Automated Setup (Recommended)

```bash
cd /vercel/share/v0-project
chmod +x setup.sh
./setup.sh
```

Then skip to Step 3.

### Option B: Manual Setup

```bash
# Create virtual environment
cd /vercel/share/v0-project
python3 -m venv venv
source venv/bin/activate

# Install Python dependencies
pip install fastapi uvicorn crewai python-dotenv aiohttp websockets groq textrazor language-tool-python pydantic

# Install Node dependencies
pnpm install
# or: npm install
```

## Step 3: Configure API Keys

```bash
# Create backend .env file
cp backend/.env backend/.env

# Edit backend/.env with your text editor
nano backend/.env
# or use your preferred editor
```

Set these variables:
```
GROQ_API_KEY=your_groq_key_here
TEXTRAZOR_API_KEY=your_textrazor_key_here
LANGUAGETOOL_API_KEY=optional
FRONTEND_URL=http://localhost:3000
```

Save and close the file.

## Step 4: Start Backend

Open a **new terminal window** and run:

```bash
cd /vercel/share/v0-project
source venv/bin/activate
cd backend
python main.py
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
```

✓ Backend is ready! Keep this terminal open.

## Step 5: Start Frontend

Open a **second new terminal window** and run:

```bash
cd /vercel/share/v0-project
pnpm dev
# or: npm run dev
```

You should see:
```
▲ Next.js 16.2.6
- Local:        http://localhost:3000
```

✓ Frontend is ready!

## Step 6: Access the Application

Open your browser and go to: **http://localhost:3000**

You should see the LexBlog AI interface with:
- Blog topic input field
- Keywords input
- Target audience field
- Writing tone selector
- "Generate Blog Post" button

## Step 7: Generate Your First Blog

1. Enter a blog topic (e.g., "The Future of Artificial Intelligence")
2. (Optional) Add keywords separated by commas
3. (Optional) Specify target audience
4. Select a writing tone
5. Click "Generate Blog Post"

Watch the real-time progress as the AI:
- Researches your topic
- Writes the blog post
- Optimizes for SEO
- Checks grammar
- Verifies facts
- Generates metadata
- Performs final review

Once complete, you can:
- **Copy** the blog post to clipboard
- **Download** it as a text file
- **Create Another Blog** to generate more posts

## Troubleshooting

### "WebSocket connection error"
- Check that backend is running on port 8000
- Look for `Uvicorn running on http://0.0.0.0:8000` in backend terminal
- Try refreshing the browser

### "Failed to connect to backend"
- Restart backend: Stop it (Ctrl+C) and run `python main.py` again
- Check that you're in the `backend` directory
- Verify virtual environment is activated

### "Invalid API Key"
- Double-check your Groq API key in `backend/.env`
- Visit https://console.groq.com/ to verify your key is correct and active
- Restart backend after updating `.env`

### "TextRazor API rate limit exceeded"
- You've hit your free tier limit (500 requests/day)
- Wait until tomorrow for the limit to reset
- Or upgrade your TextRazor account

### Frontend won't start
- Kill any process on port 3000: `lsof -i :3000` and note the PID
- Kill it: `kill -9 <PID>`
- Run `pnpm dev` again

### Python module not found
- Ensure virtual environment is activated: `source venv/bin/activate`
- Reinstall dependencies: `pip install -r requirements.txt`
- Or manually: `pip install fastapi uvicorn crewai python-dotenv aiohttp websockets groq textrazor language-tool-python pydantic`

## Next Steps

### Customize the Application
- Edit `app/page.tsx` to change the layout
- Modify `components/blog-form.tsx` to add more input options
- Update `backend/crew_workflow.py` to add custom agents

### Add Database Integration (Optional)
- Set up Supabase or similar database
- Store generated blogs for later access
- Build a blog history/library

### Deploy to Production
- Deploy frontend to Vercel: `pnpm deploy` or use Vercel CLI
- Deploy backend to Railway, Fly.io, or similar platform
- Update environment variables on hosting platform

## Architecture Overview

### Frontend (Next.js + React 19)
- `app/page.tsx` - Main entry point
- `components/blog-form.tsx` - Input form
- `components/workflow-progress.tsx` - Progress tracking
- `components/blog-output.tsx` - Output display
- `hooks/useWebSocket.ts` - WebSocket connection
- `lib/store.ts` - State management (Zustand)

### Backend (FastAPI + CrewAI)
- `backend/main.py` - FastAPI server with WebSocket
- `backend/crew_workflow.py` - CrewAI agent orchestration
- 7 AI agents for different content aspects

### Communication
- WebSocket: `ws://localhost:8000/ws/blog-workflow`
- REST API: `http://localhost:8000/api/blog/generate`
- Health check: `http://localhost:8000/health`

## Performance Tips

1. **Groq API** is fast - expect blog generation in 2-3 minutes
2. **First request** may be slower (API warming up)
3. **Multiple tabs** will work but queue requests
4. **Clear browser cache** if you experience issues

## Common Use Cases

### Blog Content Marketing
Generate blog posts for your marketing strategy with SEO optimization built-in.

### Research & Education
Create comprehensive educational blog posts with fact-checking.

### Product Documentation
Generate technical documentation with proper grammar and style.

### Content Repurposing
Generate variations of topics for different audiences and tones.

## Support & Resources

- **Groq Documentation**: https://console.groq.com/docs/
- **FastAPI Documentation**: https://fastapi.tiangolo.com/
- **CrewAI Documentation**: https://docs.crewai.com/
- **Next.js Documentation**: https://nextjs.org/docs

## What's Next?

Once you're comfortable with LexBlog AI, consider:

1. **Customizing Agents** - Add domain-specific agents
2. **Expanding API Integrations** - Add more content analysis tools
3. **Building a Database** - Store and manage your blogs
4. **Adding User Auth** - Multi-user support
5. **Deploying to Cloud** - Make it accessible anywhere
6. **Building a Dashboard** - Analytics and usage metrics

Happy blogging! 🚀
