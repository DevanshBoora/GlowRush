# GlowRush 🎨⚡

A cyberpunk-themed multiplayer AI-powered drawing and guessing game with neon aesthetics and real-time gameplay.

## 🌟 Features

- **Multiplayer Gameplay**: Join rooms with unique codes for real-time drawing battles
- **AI-Powered Scoring**: CNN-based evaluation of drawing similarity to prompts
- **Cyberpunk Aesthetics**: Neon-lit UI with glowing effects and futuristic design
- **GlowBot Assistant**: AI mascot providing hints and game guidance
- **Real-time Communication**: WebSocket-powered multiplayer experience
- **Cross-Platform**: Responsive design for desktop and mobile

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- npm or yarn
- Python 3.8+ (for AI model)
- Docker (optional, for containerized deployment)

### Automated Setup

**Windows:**
```cmd
scripts\setup.bat
```

**Linux/Mac:**
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

### Manual Installation

1. **Install dependencies**:
```bash
npm run install:all
```

2. **Start development environment**:
```bash
npm run dev
```

3. **Open your browser**:
   - Game: http://localhost:3000
   - API: http://localhost:5000
   - AI Service: http://localhost:8000

### Docker Deployment

```bash
cd deployment
docker-compose up -d
```

Access at: http://localhost

## 🎮 How to Play

1. Create or join a game room with a unique code
2. Wait for other players to join
3. Draw the given prompt on the neon canvas
4. Submit your drawing for AI evaluation
5. Guess other players' drawings
6. Earn points based on accuracy and creativity
7. Climb the leaderboard!

## 🛠 Tech Stack

- **Frontend**: React, Canvas API, WebSocket
- **Backend**: Node.js, Express, Socket.io
- **AI Model**: Python, TensorFlow/PyTorch, CNN
- **Database**: Firebase/Supabase
- **Styling**: CSS3 with cyberpunk animations

## 📁 Project Structure

```
GlowRush/
├── frontend/          # React application
├── backend/           # Node.js server
├── ai-model/          # Python AI evaluation service
├── shared/            # Shared utilities and types
├── docs/              # Documentation and assets
└── deployment/        # Deployment configurations
```

## 🎨 Design Philosophy

GlowRush embraces a cyberpunk aesthetic with:
- Dark backgrounds with neon accents
- Glowing UI elements and particle effects
- Futuristic fonts and animations
- Electric color palette (cyan, magenta, yellow)
- Smooth transitions and hover effects

## 🤖 GlowBot Features

- Real-time drawing hints
- Game state announcements
- Score celebrations
- Animated neon presence
- Interactive personality

## 📱 Responsive Design

- Desktop-first approach
- Mobile-optimized touch controls
- Tablet-friendly canvas interactions
- Cross-browser compatibility

## 🔧 Development

See individual README files in each directory for detailed setup instructions.

## 📄 License

MIT License - see LICENSE file for details.

---

**Created with ⚡ by the GlowRush Team**
