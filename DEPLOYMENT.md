# LexBlog AI - Deployment Guide

Complete guide for deploying LexBlog AI to production.

## Architecture Overview

```
┌─────────────────┐
│   Next.js 16    │  (Frontend)
│  Vercel/Other   │
└────────┬────────┘
         │ WebSocket/HTTP
         ▼
┌─────────────────┐
│   FastAPI       │  (Backend)
│ Railway/Fly.io  │
└─────────────────┘
         │
         ├─► Groq API
         ├─► TextRazor API
         └─► LanguageTool API
```

## Frontend Deployment (Next.js)

### Option 1: Vercel (Recommended)

1. **Install Vercel CLI:**
```bash
npm i -g vercel
```

2. **Deploy:**
```bash
vercel deploy
```

3. **Configure Environment Variables:**
```
NEXT_PUBLIC_BACKEND_URL=https://your-backend-url.com
```

4. **Set Custom Domain (optional):**
```bash
vercel domains add yourdomain.com
```

### Option 2: Self-Hosted (Nginx)

1. **Build the application:**
```bash
pnpm build
```

2. **Install PM2:**
```bash
npm install -g pm2
```

3. **Start with PM2:**
```bash
pm2 start pnpm --name "lexblog-frontend" -- start
pm2 save
pm2 startup
```

4. **Configure Nginx:**
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

5. **Enable SSL with Let's Encrypt:**
```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot certify -d yourdomain.com --nginx
```

## Backend Deployment (FastAPI)

### Option 1: Railway (Recommended)

1. **Install Railway CLI:**
```bash
npm i -g @railway/cli
```

2. **Login:**
```bash
railway login
```

3. **Initialize project:**
```bash
railway init
```

4. **Configure environment variables:**
- GROQ_API_KEY
- TEXTRAZOR_API_KEY
- FRONTEND_URL
- LANGUAGETOOL_API_KEY (optional)

5. **Deploy:**
```bash
railway up
```

6. **Get your backend URL:**
```bash
railway open
```

### Option 2: Fly.io

1. **Install Fly CLI:**
```bash
curl -L https://fly.io/install.sh | sh
```

2. **Create app:**
```bash
fly launch
```

3. **Configure fly.toml:**
```toml
[app]
kill_signal = "SIGTERM"
kill_timeout = 5

[env]
PYTHONUNBUFFERED = "true"

[processes]
web = "uvicorn backend.main:app --host 0.0.0.0 --port 8080"
```

4. **Set secrets:**
```bash
fly secrets set GROQ_API_KEY=your_key
fly secrets set TEXTRAZOR_API_KEY=your_key
fly secrets set FRONTEND_URL=https://yourdomain.com
```

5. **Deploy:**
```bash
fly deploy
```

### Option 3: AWS EC2

1. **Launch EC2 instance:**
```bash
# Ubuntu 22.04 LTS recommended
```

2. **Install dependencies:**
```bash
sudo apt update
sudo apt install python3-pip python3-venv git nginx supervisor

# Create non-root user
sudo useradd -m lexblog
sudo su - lexblog
```

3. **Clone repository:**
```bash
git clone your-repo.git
cd lexblog-ai
```

4. **Setup Python environment:**
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

5. **Configure supervisor:**
```ini
# /etc/supervisor/conf.d/lexblog-backend.conf
[program:lexblog-backend]
directory=/home/lexblog/lexblog-ai/backend
command=/home/lexblog/lexblog-ai/venv/bin/python main.py
autostart=true
autorestart=true
stderr_logfile=/var/log/lexblog.err.log
stdout_logfile=/var/log/lexblog.out.log
```

6. **Start service:**
```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start lexblog-backend
```

7. **Configure Nginx:**
```nginx
upstream lexblog_backend {
    server 127.0.0.1:8000;
}

server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://lexblog_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Option 4: Docker (Any Cloud)

1. **Create Dockerfile:**
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["python", "backend/main.py"]
```

2. **Create requirements.txt:**
```
fastapi==0.136.1
uvicorn==0.47.0
crewai==1.14.5
python-dotenv==1.2.2
aiohttp==3.13.5
websockets==16.0
groq==1.2.0
textrazor==1.4.1
language-tool-python==3.4.0
pydantic==2.13.4
```

3. **Build and run:**
```bash
docker build -t lexblog-backend .
docker run -p 8000:8000 \
  -e GROQ_API_KEY=your_key \
  -e TEXTRAZOR_API_KEY=your_key \
  -e FRONTEND_URL=https://yourdomain.com \
  lexblog-backend
```

4. **Deploy to cloud registry:**
```bash
# Docker Hub
docker push yourusername/lexblog-backend:latest

# Or Google Container Registry
docker tag lexblog-backend gcr.io/your-project/lexblog-backend
docker push gcr.io/your-project/lexblog-backend
```

## Environment Configuration

### Production .env (Backend)

```env
GROQ_API_KEY=your_production_groq_key
TEXTRAZOR_API_KEY=your_production_textrazor_key
LANGUAGETOOL_API_KEY=your_languagetool_key
FRONTEND_URL=https://yourdomain.com
ENVIRONMENT=production
LOG_LEVEL=info
```

### Production .env (Frontend)

```env
NEXT_PUBLIC_BACKEND_URL=https://your-api-domain.com
NEXT_PUBLIC_ENVIRONMENT=production
```

## Database Integration (Optional)

To add persistent storage for generated blogs:

### Supabase Setup

1. **Create Supabase project**
2. **Create table:**
```sql
CREATE TABLE blogs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  topic TEXT,
  tone VARCHAR(50),
  keywords TEXT[],
  seo_score INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_id UUID REFERENCES auth.users(id)
);
```

3. **Update backend:**
```python
# Add Supabase client
from supabase import create_client

supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_KEY")
)

# In workflow completion, save blog
supabase.table("blogs").insert({
    "title": title,
    "content": blog_content,
    "topic": blog_request.topic,
    ...
}).execute()
```

## Monitoring & Logging

### Application Monitoring

```bash
# Backend health check
curl https://your-api.com/health

# Monitor logs (example: Railway)
railway logs
```

### Error Tracking (Sentry)

1. **Install Sentry:**
```bash
pip install sentry-sdk
```

2. **Initialize in main.py:**
```python
import sentry_sdk

sentry_sdk.init(
    dsn=os.getenv("SENTRY_DSN"),
    environment="production"
)
```

### Analytics

Add Google Analytics to Next.js:
```bash
pnpm add @vercel/analytics
```

Update layout.tsx:
```tsx
import { Analytics } from '@vercel/analytics/next'

export default function Layout() {
  return (
    <>
      <Analytics />
    </>
  )
}
```

## Security Checklist

- [ ] API keys stored in environment variables (never in code)
- [ ] HTTPS enabled on all endpoints
- [ ] CORS properly configured
- [ ] Rate limiting implemented
- [ ] Input validation on backend
- [ ] Error messages don't expose sensitive info
- [ ] Database backups configured
- [ ] Firewall rules in place
- [ ] Regular security updates applied
- [ ] Logs monitored for suspicious activity

## Performance Optimization

### Frontend Optimization

```bash
# Enable compression
gzip on;
gzip_types text/plain application/json text/css application/javascript;

# Enable caching
add_header Cache-Control "public, max-age=3600";
```

### Backend Optimization

```python
# Add caching headers
from fastapi.middleware.gzip import GZipMiddleware
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Connection pooling
from aiohttp import TCPConnector
connector = TCPConnector(limit=100, limit_per_host=30)
```

## Scaling Considerations

### Horizontal Scaling

- Deploy multiple backend instances
- Use load balancer (Nginx, HAProxy)
- Share database across instances
- Use Redis for session management

### Vertical Scaling

- Increase CPU/memory allocation
- Optimize API calls
- Implement caching
- Use async operations

## Rollback Procedure

```bash
# Vercel
vercel rollback

# Railway
railway rollback

# Manual
git revert <commit-hash>
git push
# Redeploy
```

## Maintenance

### Regular Tasks

- [ ] Monitor API quotas
- [ ] Check error logs daily
- [ ] Review performance metrics weekly
- [ ] Update dependencies monthly
- [ ] Run security scans monthly
- [ ] Backup database weekly

### Update Procedure

1. Test locally
2. Deploy to staging
3. Verify functionality
4. Deploy to production
5. Monitor for errors
6. Rollback if needed

## Support & Resources

- **Vercel Docs:** https://vercel.com/docs
- **Railway Docs:** https://docs.railway.app/
- **Fly.io Docs:** https://fly.io/docs/
- **FastAPI Docs:** https://fastapi.tiangolo.com/deployment/
- **Docker Docs:** https://docs.docker.com/

## Cost Estimation (Monthly)

| Service | Free Tier | Paid (approx) |
|---------|-----------|---------------|
| Frontend (Vercel) | ✓ Included | $20/mo |
| Backend (Railway) | $5 included | $20-50/mo |
| Groq API | 300k/day | Pay-as-you-go |
| TextRazor | 500 reqs/day | $0.02 per request |
| Domain | - | $10-12/year |

## Next Steps

1. Choose hosting provider
2. Set up domains
3. Configure SSL/HTTPS
4. Set up monitoring
5. Configure backups
6. Set up CI/CD pipeline
7. Launch to production

For questions or issues, refer to the provider's documentation or create an issue in the repository.
