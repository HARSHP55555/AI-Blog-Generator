# LexBlog AI - Testing Guide

Complete guide for testing the LexBlog AI application.

## Environment Setup for Testing

### Backend Environment Variables

Create `backend/.env` with your test API keys:

```env
GROQ_API_KEY=your_test_groq_key
TEXTRAZOR_API_KEY=your_test_textrazor_key
LANGUAGETOOL_API_KEY=optional
FRONTEND_URL=http://localhost:3000
```

### Testing Without API Keys (Mock Mode)

The application gracefully handles missing API keys by using mock responses:

```env
# Leave these commented or set to empty
# GROQ_API_KEY=
# TEXTRAZOR_API_KEY=
# LANGUAGETOOL_API_KEY=
FRONTEND_URL=http://localhost:3000
```

The system will use simulated responses for testing UI and workflows.

## Unit Testing

### Backend Tests

```bash
# Install pytest
pip install pytest pytest-asyncio aioresponses

# Run tests
pytest backend/tests/

# Run specific test
pytest backend/tests/test_api_clients.py::test_groq_client
```

### Frontend Tests

```bash
# Install testing libraries
pnpm add -D vitest @testing-library/react @testing-library/jest-dom

# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch
```

## Integration Testing

### WebSocket Connection Test

1. Start the backend:
```bash
cd backend
python main.py
```

2. Check health endpoint:
```bash
curl http://localhost:8000/health
```

Expected response:
```json
{
  "status": "ok",
  "service": "LexBlog AI Backend"
}
```

3. Test WebSocket via browser console:
```javascript
// Open browser console (F12)
const ws = new WebSocket('ws://localhost:8000/ws/blog-workflow');

ws.onopen = () => {
  ws.send(JSON.stringify({
    topic: "Test Topic",
    keywords: ["test"],
    target_audience: "testers",
    tone: "professional"
  }));
};

ws.onmessage = (event) => {
  console.log('Received:', event.data);
};

ws.onerror = (error) => {
  console.error('Error:', error);
};
```

### API Endpoint Test

Test the HTTP endpoint:
```bash
curl -X POST http://localhost:8000/api/blog/generate \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Testing LexBlog AI",
    "keywords": ["testing", "AI"],
    "target_audience": "developers",
    "tone": "casual"
  }'
```

## End-to-End Testing

### Manual Workflow Test

1. **Start both services:**
```bash
# Terminal 1: Backend
cd backend
python main.py

# Terminal 2: Frontend
pnpm dev
```

2. **Open browser:**
Navigate to `http://localhost:3000`

3. **Fill in form:**
   - Topic: "Artificial Intelligence in Healthcare"
   - Keywords: "AI, healthcare, machine learning"
   - Audience: "Healthcare professionals"
   - Tone: "Professional"

4. **Click "Generate Blog Post"**

5. **Monitor progress:**
   - Watch workflow steps progress
   - Check console for WebSocket messages
   - Verify each step completes

6. **Verify output:**
   - Blog content displays
   - Copy functionality works
   - Download generates file
   - Metadata displays correctly

### API Integration Test

```bash
#!/bin/bash
# test_api.sh

BASE_URL="http://localhost:8000"

echo "1. Testing health endpoint..."
curl -X GET $BASE_URL/health

echo -e "\n2. Testing blog generation endpoint..."
curl -X POST $BASE_URL/api/blog/generate \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Climate Change Solutions",
    "keywords": ["climate", "sustainability", "green"],
    "target_audience": "environmentalists",
    "tone": "academic"
  }'
```

## Performance Testing

### Load Testing with Apache Bench

```bash
# Requires Apache Bench installation
# macOS: brew install httpd
# Ubuntu: sudo apt-get install apache2-utils

# Test health endpoint
ab -n 100 -c 10 http://localhost:8000/health

# Test API endpoint
ab -n 10 -c 1 -p payload.json -T application/json \
  http://localhost:8000/api/blog/generate
```

### Monitoring Response Times

```python
# test_performance.py
import asyncio
import time
from backend.api_clients import GroqClient

async def test_groq_performance():
    client = GroqClient()
    
    start = time.time()
    result = await client.generate_content("Write a short paragraph about AI")
    elapsed = time.time() - start
    
    print(f"Groq API response time: {elapsed:.2f}s")
    print(f"Content length: {len(result)} chars")

asyncio.run(test_groq_performance())
```

## Browser Testing

### Chrome DevTools

1. **Open DevTools:** F12
2. **Network Tab:**
   - Monitor WebSocket connections
   - Check message sizes
   - Verify response times

3. **Console Tab:**
   - Check for errors
   - Monitor console.log statements
   - Test WebSocket manually

4. **Application Tab:**
   - Check localStorage/sessionStorage
   - Verify cookies

### Mobile Testing

```bash
# Test responsive design
# Use Chrome DevTools Device Toggle (Ctrl+Shift+M)

# Or use real device by accessing:
# http://your-local-ip:3000
# Example: http://192.168.1.100:3000
```

## API Keys Testing

### Groq API Testing

```python
# test_groq.py
import asyncio
from backend.api_clients import GroqClient

async def test_groq():
    client = GroqClient()
    
    # Test with valid key
    result = await client.generate_content("Hello, world!")
    print("Groq test:", "PASSED" if result else "FAILED")
    
    # Test with invalid key
    client.api_key = "invalid_key"
    result = await client.generate_content("Hello, world!")
    print("Error handling test:", "PASSED" if "Mock" in result else "FAILED")

asyncio.run(test_groq())
```

### TextRazor API Testing

```bash
# Test TextRazor endpoint directly
curl -X POST https://www.textrazor.com/api/analyze \
  -H "X-TextRazor-Key: YOUR_KEY" \
  -d "text=This is a test." \
  -d "extractors=entities,topics"
```

## Common Test Scenarios

### Scenario 1: Blog Generation with All Options

**Input:**
```json
{
  "topic": "Machine Learning Best Practices",
  "keywords": ["ML", "best practices", "AI"],
  "target_audience": "Data Scientists",
  "tone": "academic"
}
```

**Expected Output:**
- 7 workflow steps complete successfully
- Blog content includes intro, sections, conclusion
- SEO score > 75
- Grammar score > 85
- Fact check accuracy > 80

### Scenario 2: Minimal Input

**Input:**
```json
{
  "topic": "Cloud Computing",
  "keywords": [],
  "target_audience": "",
  "tone": "professional"
}
```

**Expected Output:**
- Blog generates successfully
- Uses default/generated audience
- Uses professional tone

### Scenario 3: Error Handling

**Test missing API keys:**
1. Remove GROQ_API_KEY from .env
2. Attempt to generate blog
3. Should receive mock response
4. Frontend should display content

## Debugging Tips

### Backend Debugging

```python
# Add to main.py
import logging
logging.basicConfig(level=logging.DEBUG)

# Monitor specific components
logger = logging.getLogger("crew_workflow")
logger.debug("Workflow step completed")
```

### Frontend Debugging

```javascript
// Add to hooks/useWebSocket.ts
console.log('[v0] WebSocket message received:', message);

// Monitor state changes
useBlogStore.subscribe((state) => {
  console.log('[v0] Store updated:', state);
});
```

### Network Debugging

```bash
# Use netcat to monitor WebSocket traffic
nc -l localhost 8000

# Or use tcpdump
sudo tcpdump -i lo port 8000
```

## Continuous Integration

### GitHub Actions Setup

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Set up Python
        uses: actions/setup-python@v2
        with:
          python-version: '3.10'
      
      - name: Install dependencies
        run: |
          pip install -r requirements.txt
          npm install
      
      - name: Run tests
        run: |
          pytest backend/
          npm test
```

## Test Checklist

- [ ] Backend starts without errors
- [ ] Frontend builds successfully
- [ ] Health endpoint returns 200
- [ ] WebSocket connection establishes
- [ ] Blog generation completes all 7 steps
- [ ] Output displays in browser
- [ ] Copy button works
- [ ] Download button works
- [ ] Share button works (or falls back to copy)
- [ ] Error handling works (no unhandled exceptions)
- [ ] Mobile responsive layout works
- [ ] Performance acceptable (< 5 minutes for generation)

## Troubleshooting Test Issues

### "ModuleNotFoundError: No module named 'crewai'"

```bash
# Reinstall Python dependencies
pip install -r requirements.txt
```

### "WebSocket connection refused"

```bash
# Verify backend is running
curl http://localhost:8000/health

# Check port 8000 is available
lsof -i :8000

# Kill conflicting process
kill -9 <PID>
```

### "CORS error"

- Verify FRONTEND_URL in backend/.env matches actual frontend URL
- Check browser console for specific CORS error
- Ensure fastapi CORSMiddleware is configured

### "Timeout during API call"

- Increase timeout in api_clients.py
- Check internet connection
- Verify API keys are valid
- Check API service status

## Performance Benchmarks

Expected performance on standard hardware:

| Operation | Time | Notes |
|-----------|------|-------|
| Backend startup | < 5s | Including Uvicorn initialization |
| Frontend build | < 30s | Production build |
| WebSocket connection | < 500ms | After backend ready |
| Blog generation | 2-5 min | Depends on API responses |
| SEO analysis | < 10s | TextRazor |
| Grammar check | < 5s | LanguageTool |
| Page load | < 2s | After backend ready |

## Next Steps

1. **Automate Tests** - Set up CI/CD pipeline
2. **Load Testing** - Test with concurrent users
3. **Security Testing** - Validate input sanitization
4. **A/B Testing** - Test UI improvements
5. **Monitoring** - Set up production monitoring

For more information, refer to the [README.md](./README.md) and [STARTUP_GUIDE.md](./STARTUP_GUIDE.md).
