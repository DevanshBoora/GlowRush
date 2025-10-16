const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const GameManager = require('./src/gameManager');
const RoomManager = require('./src/roomManager');
const AIService = require('./src/aiService');
const { generateRoomCode, validatePlayerName, sanitizeInput } = require('./src/utils');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? process.env.FRONTEND_URL 
      : ["http://localhost:3000", "http://127.0.0.1:3000", "http://192.168.1.48:3000"],
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: false // Disable for development
}));
app.use(compression());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL 
    : ["http://localhost:3000", "http://127.0.0.1:3000", "http://192.168.1.48:3000"],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

// Only apply the global limiter in production to keep local testing smooth
if ((process.env.NODE_ENV || 'development') === 'production') {
  app.use('/api/', limiter);
}

// Initialize game services
const roomManager = new RoomManager();
const gameManager = new GameManager(io, roomManager);
const aiService = new AIService();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    rooms: roomManager.getRoomCount(),
    players: roomManager.getTotalPlayerCount()
  });
});

// API Routes
app.get('/api/stats', (req, res) => {
  res.json({
    totalRooms: roomManager.getRoomCount(),
    totalPlayers: roomManager.getTotalPlayerCount(),
    activeGames: gameManager.getActiveGameCount()
  });
});

// AI Evaluation endpoint for real-time analysis
// Per-route limiter for AI evaluations (dev-friendly burst)
const aiLimiter = rateLimit({ windowMs: 1000, max: 5 });

app.post('/api/ai/evaluate', aiLimiter, async (req, res) => {
  try {
    console.log('🤖 AI Evaluation Request Received');
    const { image, prompt, playerName, referenceImage } = req.body;
    
    if (!image || !prompt) {
      return res.status(400).json({ 
        error: 'Missing required fields: image and prompt' 
      });
    }
    
    // Short-circuit blank or nearly blank canvases to 0% to avoid misleading scores
    try {
      const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '');
      const sharp = require('sharp');
      const imgBuf = Buffer.from(base64Data, 'base64');
      const { data, info } = await sharp(imgBuf).raw().toBuffer({ resolveWithObject: true });

      let nonWhite = 0;
      for (let i = 0; i < data.length; i += info.channels) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r < 245 || g < 245 || b < 245) nonWhite++;
      }
      const coverage = nonWhite / (info.width * info.height);
      if (coverage < 0.003) {
        return res.json({
          similarity: 0,
          confidence: 0.95,
          feedback: 'Blank or nearly blank canvas',
          method: 'short_circuit'
        });
      }
    } catch (blankErr) {
      console.warn('Blank-canvas check failed:', blankErr.message);
      // proceed to normal evaluation on check failure
    }
    
    // Call AI service for evaluation
    const evaluation = await aiService.evaluateDrawing(image, prompt, playerName, referenceImage);
    
    console.log(`🎯 AI Evaluation Complete: ${evaluation.similarity}% similarity`);
    console.log(`📝 AI Method: ${evaluation.method}`);
    
    res.json(evaluation);
    
  } catch (error) {
    console.error('❌ AI Evaluation Error:', error);
    // Deterministic low value on failure to avoid confusion
    res.status(200).json({ 
      error: 'AI evaluation failed',
      similarity: 0,
      feedback: 'AI analysis temporarily unavailable',
      method: 'fallback'
    });
  }
});

// Socket.IO Connection Handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);
  
  // Store player info
  socket.playerInfo = {
    id: socket.id,
    name: null,
    roomCode: null,
    isHost: false
  };

  // Create Room
  socket.on('createRoom', async (data) => {
    try {
      const { playerName } = data;
      
      if (!validatePlayerName(playerName)) {
        socket.emit('error', { message: 'Invalid player name' });
        return;
      }

      const roomCode = generateRoomCode();
      const room = roomManager.createRoom(roomCode, socket.id, playerName);
      
      socket.playerInfo.name = sanitizeInput(playerName);
      socket.playerInfo.roomCode = roomCode;
      socket.playerInfo.isHost = true;
      
      socket.join(roomCode);
      
      socket.emit('roomCreated', { 
        roomCode, 
        playerName,
        isHost: true 
      });
      
      socket.emit('roomUpdate', {
        roomCode,
        players: room.players,
        host: room.host,
        settings: room.settings
      });

      console.log(`Room created: ${roomCode} by ${playerName}`);
    } catch (error) {
      console.error('Error creating room:', error);
      socket.emit('error', { message: 'Failed to create room' });
    }
  });

  // Join Room
  socket.on('joinRoom', async (data) => {
    try {
      const { roomCode, playerName } = data;
      
      if (!validatePlayerName(playerName) || !roomCode) {
        socket.emit('error', { message: 'Invalid room code or player name' });
        return;
      }

      const room = roomManager.getRoom(roomCode.toUpperCase());
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      if (room.players.length >= room.settings.maxPlayers) {
        socket.emit('error', { message: 'Room is full' });
        return;
      }

      if (room.players.some(p => p.name === playerName)) {
        socket.emit('error', { message: 'Player name already taken' });
        return;
      }

      roomManager.addPlayerToRoom(roomCode.toUpperCase(), socket.id, playerName);
      
      socket.playerInfo.name = sanitizeInput(playerName);
      socket.playerInfo.roomCode = roomCode.toUpperCase();
      socket.playerInfo.isHost = room.host === socket.id;
      
      socket.join(roomCode.toUpperCase());
      
      // Notify all players in room
      io.to(roomCode.toUpperCase()).emit('playerJoined', { 
        playerName,
        player: { id: socket.id, name: playerName, ready: false }
      });
      
      io.to(roomCode.toUpperCase()).emit('roomUpdate', {
        roomCode: roomCode.toUpperCase(),
        players: room.players,
        host: room.host,
        settings: room.settings
      });

      console.log(`${playerName} joined room: ${roomCode.toUpperCase()}`);
    } catch (error) {
      console.error('Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // Update Room Settings (Host only)
  socket.on('updateRoomSettings', (data) => {
    try {
      const { roomCode, settings } = data;
      const room = roomManager.getRoom(roomCode);
      
      if (!room || room.host !== socket.id) {
        socket.emit('error', { message: 'Not authorized to change settings' });
        return;
      }

      roomManager.updateRoomSettings(roomCode, settings);
      
      io.to(roomCode).emit('roomUpdate', {
        roomCode,
        players: room.players,
        host: room.host,
        settings: room.settings
      });
    } catch (error) {
      console.error('Error updating room settings:', error);
      socket.emit('error', { message: 'Failed to update settings' });
    }
  });

  // Start Game (Host only)
  socket.on('startGame', async (data) => {
    try {
      const { roomCode } = data;
      const room = roomManager.getRoom(roomCode);
      
      if (!room || room.host !== socket.id) {
        socket.emit('error', { message: 'Not authorized to start game' });
        return;
      }

      if (room.players.length < 1) {
        socket.emit('error', { message: 'Need at least 1 player to start' });
        return;
      }

      await gameManager.startGame(roomCode);
      console.log(`Game started in room: ${roomCode}`);
    } catch (error) {
      console.error('Error starting game:', error);
      socket.emit('error', { message: 'Failed to start game' });
    }
  });

  // Submit Drawing
  socket.on('submitDrawing', async (data) => {
    try {
      const { roomCode, drawingData, playerName } = data;
      
      if (!roomCode || !drawingData || !playerName) {
        socket.emit('error', { message: 'Invalid drawing submission' });
        return;
      }

      await gameManager.submitDrawing(roomCode, socket.id, playerName, drawingData);
    } catch (error) {
      console.error('Error submitting drawing:', error);
      socket.emit('error', { message: 'Failed to submit drawing' });
    }
  });

  // Submit Guess
  socket.on('submitGuess', async (data) => {
    try {
      const { roomCode, guess, playerName } = data;
      
      if (!roomCode || !guess || !playerName) {
        socket.emit('error', { message: 'Invalid guess submission' });
        return;
      }

      await gameManager.submitGuess(roomCode, socket.id, playerName, sanitizeInput(guess));
    } catch (error) {
      console.error('Error submitting guess:', error);
      socket.emit('error', { message: 'Failed to submit guess' });
    }
  });

  // Leave Room
  socket.on('leaveRoom', (data) => {
    try {
      const { roomCode, playerName } = data;
      handlePlayerLeave(socket, roomCode, playerName);
    } catch (error) {
      console.error('Error leaving room:', error);
    }
  });

  // Handle Disconnect
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    
    if (socket.playerInfo.roomCode) {
      handlePlayerLeave(socket, socket.playerInfo.roomCode, socket.playerInfo.name);
    }
  });

  // Helper function to handle player leaving
  function handlePlayerLeave(socket, roomCode, playerName) {
    if (!roomCode) return;

    const room = roomManager.getRoom(roomCode);
    if (!room) return;

    // Remove player from room
    roomManager.removePlayerFromRoom(roomCode, socket.id);
    
    // Leave socket room
    socket.leave(roomCode);
    
    // Notify other players
    socket.to(roomCode).emit('playerLeft', { playerName });
    
    // Update room info
    const updatedRoom = roomManager.getRoom(roomCode);
    if (updatedRoom && updatedRoom.players.length > 0) {
      io.to(roomCode).emit('roomUpdate', {
        roomCode,
        players: updatedRoom.players,
        host: updatedRoom.host,
        settings: updatedRoom.settings
      });
    } else if (updatedRoom && updatedRoom.players.length === 0) {
      // Clean up empty room
      roomManager.deleteRoom(roomCode);
      gameManager.endGame(roomCode);
    }

    // Reset player info
    socket.playerInfo = {
      id: socket.id,
      name: null,
      roomCode: null,
      isHost: false
    };

    console.log(`${playerName} left room: ${roomCode}`);
  }
});

// Error handling
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Start server
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`🚀 GlowRush server running on ${HOST}:${PORT}`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`⚡ WebSocket server ready for connections`);
  console.log(`🔗 Local access: http://localhost:${PORT}`);
  console.log(`🔗 Network access: http://192.168.1.48:${PORT}`);
});
