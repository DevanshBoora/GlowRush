# GlowRush API Documentation

## Overview

GlowRush uses a combination of REST API endpoints and WebSocket connections for real-time multiplayer functionality.

## Base URLs

- **Development**: `http://localhost:5000`
- **Production**: `https://your-domain.com`

## Authentication

Currently, GlowRush uses session-based authentication. Future versions will implement JWT tokens.

## REST API Endpoints

### Health Check

#### GET /health
Returns server health status.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-10-11T15:32:44.000Z",
  "uptime": 3600,
  "rooms": 5,
  "players": 23
}
```

### Game Statistics

#### GET /api/stats
Returns current game statistics.

**Response:**
```json
{
  "totalRooms": 15,
  "totalPlayers": 67,
  "activeGames": 8
}
```

## WebSocket Events

### Connection

Connect to: `ws://localhost:5000` (development) or `wss://your-domain.com` (production)

### Client → Server Events

#### createRoom
Create a new game room.

**Payload:**
```json
{
  "playerName": "string (2-20 chars)"
}
```

**Response Events:**
- `roomCreated`
- `roomUpdate`
- `error`

#### joinRoom
Join an existing game room.

**Payload:**
```json
{
  "roomCode": "string (6 chars)",
  "playerName": "string (2-20 chars)"
}
```

**Response Events:**
- `playerJoined`
- `roomUpdate`
- `error`

#### updateRoomSettings
Update room settings (host only).

**Payload:**
```json
{
  "roomCode": "string",
  "settings": {
    "maxPlayers": "number (2-8)",
    "roundTime": "number (30-300)",
    "rounds": "number (1-10)"
  }
}
```

#### startGame
Start the game (host only).

**Payload:**
```json
{
  "roomCode": "string"
}
```

#### submitDrawing
Submit a drawing for evaluation.

**Payload:**
```json
{
  "roomCode": "string",
  "drawingData": "string (base64 image)",
  "playerName": "string"
}
```

#### submitGuess
Submit a guess for another player's drawing.

**Payload:**
```json
{
  "roomCode": "string",
  "guess": "string",
  "playerName": "string"
}
```

#### leaveRoom
Leave the current room.

**Payload:**
```json
{
  "roomCode": "string",
  "playerName": "string"
}
```

### Server → Client Events

#### roomCreated
Sent when a room is successfully created.

**Payload:**
```json
{
  "roomCode": "string",
  "playerName": "string",
  "isHost": true
}
```

#### roomUpdate
Sent when room state changes.

**Payload:**
```json
{
  "roomCode": "string",
  "players": [
    {
      "id": "string",
      "name": "string",
      "ready": "boolean",
      "isHost": "boolean"
    }
  ],
  "host": "string",
  "settings": {
    "maxPlayers": "number",
    "roundTime": "number",
    "rounds": "number"
  }
}
```

#### playerJoined
Sent when a player joins the room.

**Payload:**
```json
{
  "playerName": "string",
  "player": {
    "id": "string",
    "name": "string",
    "ready": false
  }
}
```

#### playerLeft
Sent when a player leaves the room.

**Payload:**
```json
{
  "playerName": "string"
}
```

#### gameStarted
Sent when the game begins.

**Payload:**
```json
{
  "currentRound": 1,
  "totalRounds": 3,
  "currentPrompt": "string",
  "timeLeft": 60
}
```

#### phaseChanged
Sent when game phase changes.

**Payload:**
```json
{
  "phase": "drawing|guessing|results",
  "timeLeft": "number",
  "currentPrompt": "string (if drawing phase)",
  "drawings": "array (if guessing phase)"
}
```

#### timeUpdate
Sent periodically during timed phases.

**Payload:**
```json
{
  "timeLeft": "number"
}
```

#### drawingSubmitted
Sent when a player submits a drawing.

**Payload:**
```json
{
  "playerName": "string",
  "submissionCount": "number",
  "totalPlayers": "number"
}
```

#### roundResults
Sent at the end of each round.

**Payload:**
```json
{
  "round": 1,
  "prompt": "string",
  "playerResults": [
    {
      "playerId": "string",
      "playerName": "string",
      "drawing": "string (base64)",
      "aiScore": 85,
      "speedBonus": 15,
      "guessBonus": 10,
      "score": 110
    }
  ]
}
```

#### gameStats
Sent to update game statistics.

**Payload:**
```json
{
  "currentRound": 2,
  "totalRounds": 3,
  "scores": {
    "PlayerName1": 250,
    "PlayerName2": 180
  }
}
```

#### gameEnded
Sent when the game is complete.

**Payload:**
```json
{
  "finalScores": {
    "PlayerName1": 450,
    "PlayerName2": 320
  },
  "winner": "PlayerName1",
  "totalRounds": 3,
  "roundHistory": "array",
  "gameStats": {
    "bestRound": {
      "round": 2,
      "averageScore": 95
    },
    "mostCreative": "PlayerName1",
    "fastestPlayer": "PlayerName2",
    "aiFavorite": "PlayerName1"
  }
}
```

#### error
Sent when an error occurs.

**Payload:**
```json
{
  "message": "string"
}
```

## AI Service API

### Base URL
- **Development**: `http://localhost:8000`
- **Production**: `https://your-domain.com/ai`

### Endpoints

#### POST /evaluate
Evaluate a single drawing.

**Request:**
```json
{
  "image": "string (base64)",
  "prompt": "string",
  "player_name": "string (optional)",
  "model": "drawing-similarity-v1"
}
```

**Response:**
```json
{
  "similarity": 85.5,
  "confidence": 0.92,
  "feedback": "Excellent representation of cat!",
  "features_detected": ["circular_shapes", "detailed_features"],
  "processing_time": 1.234,
  "model_used": "drawing-similarity-v1"
}
```

#### POST /batch-evaluate
Evaluate multiple drawings.

**Request:**
```json
{
  "drawings": [
    {
      "image": "string (base64)",
      "prompt": "string",
      "player_name": "string"
    }
  ]
}
```

**Response:**
```json
{
  "results": [
    {
      "similarity": 85.5,
      "confidence": 0.92,
      "features_detected": ["circular_shapes"]
    }
  ],
  "total_drawings": 1,
  "processing_time": 2.456,
  "average_time_per_drawing": 2.456
}
```

#### GET /health
AI service health check.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-10-11T15:32:44.000Z",
  "models_loaded": true,
  "version": "1.0.0"
}
```

#### GET /models
Get information about loaded models.

**Response:**
```json
{
  "drawing_classifier": {
    "loaded": true,
    "model_type": "CNN-ResNet",
    "version": "1.0.0",
    "supported_classes": ["cat", "dog", "house", "..."]
  },
  "similarity_scorer": {
    "loaded": true,
    "model_type": "Hybrid-Similarity",
    "version": "1.0.0"
  }
}
```

## Error Codes

### HTTP Status Codes
- `200` - Success
- `400` - Bad Request
- `401` - Unauthorized
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

### WebSocket Error Messages
- `"Invalid player name"` - Player name validation failed
- `"Room not found"` - Specified room doesn't exist
- `"Room is full"` - Cannot join, room at capacity
- `"Player name already taken"` - Name conflict in room
- `"Not authorized to start game"` - Only host can start
- `"Need at least 2 players to start"` - Insufficient players
- `"Not in drawing phase"` - Invalid drawing submission timing
- `"Invalid drawing submission"` - Malformed drawing data

## Rate Limits

- **API Endpoints**: 100 requests per 15 minutes per IP
- **WebSocket Events**: 10 events per second per connection
- **AI Evaluation**: 5 requests per second per IP

## Data Formats

### Image Data
- Format: Base64 encoded data URL
- Supported formats: PNG, JPEG, GIF, WebP
- Maximum size: 10MB
- Recommended size: 800x600 pixels

### Room Codes
- Format: 6 uppercase alphanumeric characters
- Example: `ABC123`

### Player Names
- Length: 2-20 characters
- Allowed: Letters, numbers, spaces, hyphens, underscores, periods
- Forbidden: Inappropriate content, system reserved names

## WebSocket Connection Example

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000');

// Create room
socket.emit('createRoom', { playerName: 'Player1' });

// Listen for room creation
socket.on('roomCreated', (data) => {
  console.log('Room created:', data.roomCode);
});

// Handle errors
socket.on('error', (error) => {
  console.error('Error:', error.message);
});
```

## Best Practices

1. **Connection Management**
   - Always handle disconnect events
   - Implement reconnection logic
   - Clean up event listeners

2. **Error Handling**
   - Listen for error events
   - Validate data before sending
   - Implement user-friendly error messages

3. **Performance**
   - Compress images before sending
   - Debounce rapid events
   - Use efficient data structures

4. **Security**
   - Validate all input data
   - Sanitize user-generated content
   - Implement rate limiting on client side
