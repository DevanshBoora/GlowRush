@echo off
echo ========================================
echo    GlowRush Setup Script for Windows
echo ========================================
echo.

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

:: Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org/
    pause
    exit /b 1
)

:: Check if Docker is installed (optional)
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo WARNING: Docker is not installed. You can still run the project locally.
    echo For full deployment, install Docker Desktop from https://docker.com/
    echo.
)

echo Setting up GlowRush project...
echo.

:: Install main project dependencies
echo Installing main project dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install main dependencies
    pause
    exit /b 1
)

:: Setup Frontend
echo.
echo Setting up Frontend...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install frontend dependencies
    pause
    exit /b 1
)
cd ..

:: Setup Backend
echo.
echo Setting up Backend...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install backend dependencies
    pause
    exit /b 1
)

:: Copy environment file
if not exist .env (
    copy .env.example .env
    echo Created .env file from template
    echo Please edit .env file with your configuration
)
cd ..

:: Setup AI Model
echo.
echo Setting up AI Model...
cd ai-model
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ERROR: Failed to install AI model dependencies
    pause
    exit /b 1
)
cd ..

:: Create necessary directories
echo.
echo Creating project directories...
if not exist "backend\uploads" mkdir "backend\uploads"
if not exist "backend\logs" mkdir "backend\logs"
if not exist "ai-model\models\pretrained" mkdir "ai-model\models\pretrained"
if not exist "deployment\ssl" mkdir "deployment\ssl"

echo.
echo ========================================
echo    Setup Complete! 
echo ========================================
echo.
echo To start the development environment:
echo   1. Run: npm run dev
echo   2. Open: http://localhost:3000
echo.
echo To start with Docker:
echo   1. Run: docker-compose up -d
echo   2. Open: http://localhost
echo.
echo For production deployment, see deployment/README.md
echo.
pause
