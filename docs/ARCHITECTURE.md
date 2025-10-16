# GlowRush Architecture Documentation

## 🏗️ System Overview

GlowRush is a modern, scalable multiplayer drawing game built with a microservices architecture. The system consists of three main services working together to provide real-time gameplay with AI-powered drawing evaluation.

```mermaid
graph TB
    subgraph "Client Layer"
        A[React Frontend]
        B[Mobile App]
    end
    
    subgraph "API Gateway"
        C[Nginx Reverse Proxy]
    end
    
    subgraph "Application Layer"
        D[Node.js Backend]
        E[WebSocket Server]
        F[Python AI Service]
    end
    
    subgraph "Data Layer"
        G[Redis Cache]
        H[MongoDB Database]
        I[File Storage]
    end
    
    subgraph "Infrastructure"
        J[Docker Containers]
        K[Monitoring Stack]
    end
    
    A --> C
    B --> C
    C --> D
    C --> E
    C --> F
    D --> G
    D --> H
    E --> G
    F --> I
    D --> J
    E --> J
    F --> J
    J --> K
```

## 🎯 Core Components

### Frontend (React Application)
**Technology Stack:**
- React 18 with Hooks
- Canvas API for drawing
- Socket.IO client for real-time communication
- CSS3 with cyberpunk animations
- Responsive design for cross-platform support

**Key Features:**
- Real-time drawing canvas with neon effects
- Multiplayer lobby and game management
- AI-powered GlowBot assistant
- Particle background animations
- Cyberpunk-themed UI components

**Architecture Patterns:**
- Component-based architecture
- Custom hooks for state management
- Context API for global state
- Event-driven communication

### Backend (Node.js Server)
**Technology Stack:**
- Node.js with Express framework
- Socket.IO for WebSocket communication
- Redis for session management
- MongoDB for data persistence
- Docker for containerization

**Core Modules:**
- **Room Manager**: Handles game room lifecycle
- **Game Manager**: Orchestrates gameplay flow
- **Player Manager**: Manages player sessions
- **AI Integration**: Interfaces with AI service

**Design Patterns:**
- Singleton pattern for managers
- Observer pattern for events
- Factory pattern for room creation
- Strategy pattern for game modes

### AI Service (Python FastAPI)
**Technology Stack:**
- FastAPI for high-performance API
- PyTorch/TensorFlow for ML models
- OpenCV for image processing
- NumPy for numerical computations
- Docker with GPU support

**AI Components:**
- **Drawing Classifier**: Identifies objects in drawings
- **Similarity Scorer**: Compares drawings to prompts
- **Image Processor**: Preprocesses drawing data
- **Prompt Analyzer**: Understands drawing requirements

## 🔄 Data Flow Architecture

### Game Session Flow
```mermaid
sequenceDiagram
    participant C as Client
    participant B as Backend
    participant A as AI Service
    participant R as Redis
    participant M as MongoDB
    
    C->>B: Create/Join Room
    B->>R: Store Session
    B->>C: Room Created/Joined
    
    C->>B: Start Game
    B->>B: Initialize Game State
    B->>C: Game Started
    
    C->>B: Submit Drawing
    B->>A: Evaluate Drawing
    A->>B: AI Score
    B->>R: Update Scores
    B->>C: Round Results
    
    B->>M: Save Game Data
    B->>C: Game Complete
```

### Real-time Communication
```mermaid
graph LR
    A[Client Events] --> B[WebSocket Handler]
    B --> C[Event Validator]
    C --> D[Business Logic]
    D --> E[State Manager]
    E --> F[Broadcast Engine]
    F --> G[All Clients]
    
    D --> H[AI Service]
    H --> D
    
    E --> I[Redis Cache]
    E --> J[MongoDB]
```

## 🗄️ Database Design

### MongoDB Collections

#### Games Collection
```javascript
{
  _id: ObjectId,
  roomCode: String,
  hostId: String,
  players: [{
    id: String,
    name: String,
    joinedAt: Date,
    isHost: Boolean
  }],
  settings: {
    maxPlayers: Number,
    roundTime: Number,
    rounds: Number
  },
  gameState: String, // 'lobby', 'playing', 'finished'
  rounds: [{
    roundNumber: Number,
    prompt: String,
    submissions: [{
      playerId: String,
      drawingData: String,
      submittedAt: Date,
      aiScore: Number
    }],
    results: [{
      playerId: String,
      score: Number,
      rank: Number
    }]
  }],
  finalScores: Map,
  createdAt: Date,
  updatedAt: Date,
  completedAt: Date
}
```

#### Players Collection
```javascript
{
  _id: ObjectId,
  socketId: String,
  name: String,
  currentRoom: String,
  stats: {
    gamesPlayed: Number,
    totalScore: Number,
    averageScore: Number,
    bestScore: Number,
    favoritePrompts: [String]
  },
  createdAt: Date,
  lastActive: Date
}
```

### Redis Data Structures

#### Session Management
```redis
# Player sessions
player:{socketId} -> {playerId, name, roomCode, joinedAt}

# Room state
room:{roomCode} -> {players, settings, gameState, currentRound}

# Active games
game:{roomCode} -> {phase, timeLeft, currentPrompt, submissions}

# Leaderboards
leaderboard:daily -> ZSET {playerId: score}
leaderboard:weekly -> ZSET {playerId: score}
```

## 🔧 Service Architecture

### Microservices Design

#### Backend Service
**Responsibilities:**
- WebSocket connection management
- Game logic orchestration
- Player session handling
- Room lifecycle management
- Real-time event broadcasting

**APIs:**
- REST endpoints for health checks and stats
- WebSocket events for real-time communication
- Internal APIs for service communication

#### AI Service
**Responsibilities:**
- Drawing classification and analysis
- Similarity scoring algorithms
- Image preprocessing and enhancement
- Prompt understanding and feature extraction

**APIs:**
- REST endpoints for drawing evaluation
- Batch processing for multiple drawings
- Health monitoring and model status

### Inter-Service Communication

#### Synchronous Communication
- HTTP/REST for request-response patterns
- Used for AI evaluation requests
- Health checks and status queries

#### Asynchronous Communication
- Event-driven architecture for game events
- Redis pub/sub for real-time updates
- Message queues for background processing

## 🚀 Scalability Architecture

### Horizontal Scaling

#### Load Balancing
```mermaid
graph TB
    A[Load Balancer] --> B[Backend Instance 1]
    A --> C[Backend Instance 2]
    A --> D[Backend Instance N]
    
    B --> E[Redis Cluster]
    C --> E
    D --> E
    
    B --> F[MongoDB Replica Set]
    C --> F
    D --> F
```

#### WebSocket Scaling
- Sticky sessions for WebSocket connections
- Redis adapter for Socket.IO clustering
- Horizontal pod autoscaling in Kubernetes

#### AI Service Scaling
- GPU-accelerated inference
- Model caching and optimization
- Batch processing for efficiency
- Auto-scaling based on queue length

### Caching Strategy

#### Multi-Level Caching
```mermaid
graph TB
    A[Client Cache] --> B[CDN Cache]
    B --> C[Nginx Cache]
    C --> D[Redis Cache]
    D --> E[Application Cache]
    E --> F[Database]
```

#### Cache Patterns
- **Write-Through**: Game state updates
- **Write-Behind**: Analytics data
- **Cache-Aside**: Player statistics
- **Refresh-Ahead**: Popular game rooms

## 🔒 Security Architecture

### Authentication & Authorization
```mermaid
graph LR
    A[Client] --> B[API Gateway]
    B --> C[Auth Middleware]
    C --> D[JWT Validation]
    D --> E[Rate Limiting]
    E --> F[Backend Service]
    
    C --> G[Session Store]
    D --> H[User Database]
```

### Security Layers

#### Network Security
- HTTPS/WSS encryption
- CORS policy enforcement
- Rate limiting and DDoS protection
- Firewall rules and VPC isolation

#### Application Security
- Input validation and sanitization
- SQL injection prevention
- XSS protection headers
- CSRF token validation

#### Data Security
- Encryption at rest and in transit
- PII data anonymization
- Secure session management
- Audit logging

## 📊 Monitoring & Observability

### Metrics Collection
```mermaid
graph TB
    A[Application Metrics] --> B[Prometheus]
    C[System Metrics] --> B
    D[Custom Metrics] --> B
    
    B --> E[Grafana Dashboards]
    B --> F[Alert Manager]
    
    G[Application Logs] --> H[ELK Stack]
    I[Error Tracking] --> J[Sentry]
```

### Key Metrics

#### Performance Metrics
- Response time percentiles
- Throughput (requests/second)
- WebSocket connection count
- AI inference latency

#### Business Metrics
- Active players count
- Games per hour
- Average session duration
- Player retention rate

#### System Metrics
- CPU and memory usage
- Database connection pool
- Cache hit/miss ratios
- Error rates and types

### Logging Strategy

#### Structured Logging
```json
{
  "timestamp": "2023-10-11T15:32:44.000Z",
  "level": "INFO",
  "service": "backend",
  "event": "player_joined",
  "roomCode": "ABC123",
  "playerId": "player_456",
  "playerName": "Artist123",
  "metadata": {
    "playerCount": 3,
    "gameState": "lobby"
  }
}
```

#### Log Levels
- **ERROR**: System errors, exceptions
- **WARN**: Performance issues, deprecated features
- **INFO**: Business events, user actions
- **DEBUG**: Detailed execution flow

## 🔄 Deployment Architecture

### Container Orchestration
```mermaid
graph TB
    subgraph "Kubernetes Cluster"
        A[Ingress Controller]
        
        subgraph "Frontend Namespace"
            B[React Pods]
            C[Nginx Pods]
        end
        
        subgraph "Backend Namespace"
            D[Node.js Pods]
            E[WebSocket Pods]
        end
        
        subgraph "AI Namespace"
            F[Python AI Pods]
            G[GPU Nodes]
        end
        
        subgraph "Data Namespace"
            H[Redis Cluster]
            I[MongoDB Replica Set]
        end
    end
    
    A --> B
    A --> D
    A --> F
    D --> H
    D --> I
    F --> G
```

### CI/CD Pipeline
```mermaid
graph LR
    A[Code Commit] --> B[Build & Test]
    B --> C[Security Scan]
    C --> D[Container Build]
    D --> E[Registry Push]
    E --> F[Deploy to Staging]
    F --> G[Integration Tests]
    G --> H[Deploy to Production]
    H --> I[Health Checks]
```

### Environment Management

#### Development
- Local Docker Compose setup
- Hot reloading for rapid development
- Mock AI service for testing
- SQLite for lightweight database

#### Staging
- Kubernetes cluster
- Production-like data volumes
- Full AI model deployment
- Automated testing suite

#### Production
- Multi-region deployment
- Auto-scaling policies
- Backup and disaster recovery
- Performance monitoring

## 🔮 Future Architecture Considerations

### Planned Enhancements

#### Microservices Evolution
- User management service
- Analytics service
- Notification service
- Content moderation service

#### Technology Upgrades
- GraphQL for flexible APIs
- gRPC for service communication
- Event sourcing for audit trails
- CQRS for read/write separation

#### Scalability Improvements
- Multi-region deployment
- Edge computing for AI inference
- CDN for static assets
- Database sharding strategies

### Performance Optimizations

#### Frontend Optimizations
- Code splitting and lazy loading
- Service worker for offline support
- WebAssembly for performance-critical code
- Progressive Web App features

#### Backend Optimizations
- Connection pooling optimization
- Caching layer improvements
- Database query optimization
- Async processing patterns

#### AI Service Optimizations
- Model quantization and pruning
- Edge AI deployment
- Batch inference optimization
- GPU memory management

---

This architecture provides a solid foundation for GlowRush's current needs while maintaining flexibility for future growth and enhancements.
