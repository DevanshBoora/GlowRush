import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import io from 'socket.io-client';
import HomePage from './components/HomePage';
import GameLobby from './components/GameLobby';
import GameRoom from './components/GameRoom';
import Leaderboard from './components/Leaderboard';
import ParticleBackground from './components/ParticleBackground';
import GlowBot from './components/GlowBot';
import './App.css';

const SOCKET_URL = process.env.NODE_ENV === 'production' 
  ? 'https://your-production-url.com' 
  : window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : `http://${window.location.hostname}:5000`;

function App() {
  const [socket, setSocket] = useState(null);
  const [player, setPlayer] = useState(null);
  const [gameState, setGameState] = useState('menu'); // menu, lobby, playing, finished
  const [roomCode, setRoomCode] = useState('');
  const [gameData, setGameData] = useState(null);
  const [glowBotMessage, setGlowBotMessage] = useState('Welcome to GlowRush! Ready to create some neon art?');

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('Connected to server');
      setSocket(newSocket);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    // Game event listeners
    newSocket.on('playerJoined', (data) => {
      setGlowBotMessage(`Player ${data.playerName} joined the game!`);
    });

    newSocket.on('gameStarted', (data) => {
      setGameState('playing');
      setGameData(data);
      setGlowBotMessage('Game started! Time to show your artistic skills!');
    });

    newSocket.on('roundStarted', (data) => {
      setGameData(prev => ({ ...prev, ...data }));
      setGlowBotMessage(`New round! Draw: "${data.prompt}"`);
    });

    newSocket.on('roundEnded', (data) => {
      setGameData(prev => ({ ...prev, ...data }));
      setGlowBotMessage('Round complete! Calculating scores...');
    });

    newSocket.on('gameEnded', (data) => {
      setGameState('finished');
      setGameData(prev => ({ ...prev, ...data }));
      setGlowBotMessage(`Game over! Winner: ${data.winner}`);
    });

    newSocket.on('roomCreated', (data) => {
      setRoomCode(data.roomCode);
      setGlowBotMessage(`Room created! Share code: ${data.roomCode}`);
    });

    newSocket.on('roomJoined', (data) => {
      setRoomCode(data.roomCode);
      setGameData(data);
      setGlowBotMessage(`Joined room ${data.roomCode}!`);
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
      setGlowBotMessage(`Error: ${error.message}`);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const joinRoom = (code, playerName) => {
    if (socket && code && playerName) {
      socket.emit('joinRoom', { roomCode: code, playerName });
      setRoomCode(code);
      setPlayer({ name: playerName });
      setGameState('lobby');
    }
  };

  const createRoom = (playerName) => {
    if (socket && playerName) {
      socket.emit('createRoom', { playerName });
      setPlayer({ name: playerName });
      setGameState('lobby');
    }
  };

  const startGame = () => {
    if (socket && roomCode) {
      socket.emit('startGame', { roomCode });
    }
  };

  const submitDrawing = (drawingData) => {
    if (socket && roomCode) {
      socket.emit('submitDrawing', { 
        roomCode, 
        drawingData,
        playerName: player.name 
      });
    }
  };

  const submitGuess = (guess) => {
    if (socket && roomCode) {
      socket.emit('submitGuess', { 
        roomCode, 
        guess,
        playerName: player.name 
      });
    }
  };

  const leaveRoom = () => {
    if (socket && roomCode) {
      socket.emit('leaveRoom', { roomCode, playerName: player.name });
    }
    setGameState('menu');
    setRoomCode('');
    setPlayer(null);
    setGameData(null);
    setGlowBotMessage('Welcome back to GlowRush!');
  };

  return (
    <div className="App">
      <ParticleBackground />
      <GlowBot message={glowBotMessage} />
      
      <Router>
        <Routes>
          <Route 
            path="/" 
            element={
              gameState === 'menu' ? (
                <HomePage 
                  onJoinRoom={joinRoom}
                  onCreateRoom={createRoom}
                />
              ) : gameState === 'lobby' ? (
                <Navigate to="/lobby" replace />
              ) : gameState === 'playing' ? (
                <Navigate to="/game" replace />
              ) : (
                <Navigate to="/leaderboard" replace />
              )
            } 
          />
          
          <Route 
            path="/lobby" 
            element={
              gameState === 'lobby' ? (
                <GameLobby
                  roomCode={roomCode}
                  player={player}
                  gameData={gameData}
                  onStartGame={startGame}
                  onLeaveRoom={leaveRoom}
                  socket={socket}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          
          <Route 
            path="/game" 
            element={
              gameState === 'playing' ? (
                <GameRoom
                  roomCode={roomCode}
                  player={player}
                  gameData={gameData}
                  onSubmitDrawing={submitDrawing}
                  onSubmitGuess={submitGuess}
                  onLeaveRoom={leaveRoom}
                  socket={socket}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          
          <Route 
            path="/leaderboard" 
            element={
              <Leaderboard
                gameData={gameData}
                onPlayAgain={() => setGameState('menu')}
                onLeaveRoom={leaveRoom}
              />
            } 
          />
        </Routes>
      </Router>
    </div>
  );
}

export default App;
