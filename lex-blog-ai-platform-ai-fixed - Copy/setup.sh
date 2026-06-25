#!/bin/bash

# LexBlog AI Setup Script
# This script sets up both the frontend and backend environments

echo "========================================="
echo "LexBlog AI - Setup Script"
echo "========================================="
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.10 or higher."
    exit 1
fi

echo "✓ Python 3 found"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18 or higher."
    exit 1
fi

echo "✓ Node.js found ($(node --version))"

# Create Python virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo ""
    echo "Creating Python virtual environment..."
    python3 -m venv venv
    echo "✓ Virtual environment created"
fi

# Activate virtual environment
echo ""
echo "Activating virtual environment..."
source venv/bin/activate
echo "✓ Virtual environment activated"

# Install Python dependencies
echo ""
echo "Installing Python dependencies..."
pip install --upgrade pip setuptools wheel > /dev/null 2>&1
pip install fastapi uvicorn crewai python-dotenv aiohttp websockets groq textrazor language-tool-python pydantic > /dev/null 2>&1
echo "✓ Python dependencies installed"

# Install frontend dependencies
echo ""
echo "Installing Node.js dependencies..."
(cd frontend && (pnpm install > /dev/null 2>&1 || npm install > /dev/null 2>&1))
echo "✓ Node.js dependencies installed"

# Create backend .env file if it doesn't exist
if [ ! -f "backend/.env" ]; then
    echo ""
    echo "Creating backend .env file..."
    cp backend/.env.example backend/.env
    echo "✓ Backend .env file created (update with your API keys)"
fi

echo ""
echo "========================================="
echo "Setup Complete! ✓"
echo "========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Update API Keys in backend/.env:"
echo "   - GROQ_API_KEY (from https://console.groq.com/)"
echo "   - TEXTRAZOR_API_KEY (from https://www.textrazor.com/)"
echo ""
echo "2. Start the backend:"
echo "   source venv/bin/activate"
echo "   cd backend"
echo "   python main.py"
echo ""
echo "3. In a new terminal, start the frontend:"
echo "   cd frontend"
echo "   pnpm dev (or npm run dev)"
echo ""
echo "4. Open http://localhost:3000 in your browser"
echo ""
