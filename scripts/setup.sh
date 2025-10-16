#!/bin/bash

echo "========================================"
echo "   GlowRush Setup Script for Linux/Mac"
echo "========================================"
echo

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed or not in PATH"
    print_error "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    print_error "Python 3 is not installed or not in PATH"
    print_error "Please install Python 3.8+ from https://python.org/"
    exit 1
fi

# Check if Docker is installed (optional)
if ! command -v docker &> /dev/null; then
    print_warning "Docker is not installed. You can still run the project locally."
    print_warning "For full deployment, install Docker from https://docker.com/"
    echo
fi

print_status "Setting up GlowRush project..."
echo

# Install main project dependencies
print_status "Installing main project dependencies..."
npm install
if [ $? -ne 0 ]; then
    print_error "Failed to install main dependencies"
    exit 1
fi

# Setup Frontend
echo
print_status "Setting up Frontend..."
cd frontend
npm install
if [ $? -ne 0 ]; then
    print_error "Failed to install frontend dependencies"
    exit 1
fi
cd ..

# Setup Backend
echo
print_status "Setting up Backend..."
cd backend
npm install
if [ $? -ne 0 ]; then
    print_error "Failed to install backend dependencies"
    exit 1
fi

# Copy environment file
if [ ! -f .env ]; then
    cp .env.example .env
    print_status "Created .env file from template"
    print_warning "Please edit .env file with your configuration"
fi
cd ..

# Setup AI Model
echo
print_status "Setting up AI Model..."
cd ai-model

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    print_status "Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
if [ $? -ne 0 ]; then
    print_error "Failed to install AI model dependencies"
    exit 1
fi

cd ..

# Create necessary directories
echo
print_status "Creating project directories..."
mkdir -p backend/uploads
mkdir -p backend/logs
mkdir -p ai-model/models/pretrained
mkdir -p deployment/ssl

# Set executable permissions
chmod +x scripts/*.sh

echo
echo "========================================"
echo "    Setup Complete! "
echo "========================================"
echo
echo "To start the development environment:"
echo "  1. Run: npm run dev"
echo "  2. Open: http://localhost:3000"
echo
echo "To start with Docker:"
echo "  1. Run: docker-compose up -d"
echo "  2. Open: http://localhost"
echo
echo "For production deployment, see deployment/README.md"
echo
