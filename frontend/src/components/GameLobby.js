import React, { useState, useEffect } from 'react';
import './GameLobby.css';

const GameLobby = ({ roomCode, player, gameData, onStartGame, onLeaveRoom, socket }) => {
  const [players, setPlayers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [roomSettings, setRoomSettings] = useState({
    maxPlayers: 6,
    roundTime: 60,
    rounds: 3
  });

  useEffect(() => {
    if (socket) {
      socket.on('roomUpdate', (data) => {
        setPlayers(data.players || []);
        setIsHost(data.host === socket.id);
        if (data.roomCode && !roomCode) {
          // Handle room code update for newly created rooms
        }
      });

      socket.on('roomCreated', (data) => {
        setIsHost(data.isHost);
      });

      socket.on('playerJoined', (data) => {
        setPlayers(prev => [...prev, data.player]);
      });

      socket.on('playerLeft', (data) => {
        setPlayers(prev => prev.filter(p => p.name !== data.playerName));
      });

      return () => {
        socket.off('roomUpdate');
        socket.off('roomCreated');
        socket.off('playerJoined');
        socket.off('playerLeft');
      };
    }
  }, [socket, player, roomCode]);

  const handleStartGame = () => {
    if (isHost && players.length >= 1) {
      onStartGame();
    }
  };

  const updateRoomSettings = (setting, value) => {
    if (isHost && socket) {
      const newSettings = { ...roomSettings, [setting]: value };
      setRoomSettings(newSettings);
      socket.emit('updateRoomSettings', { roomCode, settings: newSettings });
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    // Could add a toast notification here
  };

  return (
    <div className="game-lobby">
      <div className="main-container">
        <header className="lobby-header">
          <h1 className="lobby-title title-glow">Game Lobby</h1>
          <div className="room-info">
            <div className="room-code-display">
              <span className="code-label">Room Code:</span>
              <span className="code-value" onClick={copyRoomCode}>
                {roomCode || 'LOADING'}
              </span>
              <button className="copy-btn" onClick={copyRoomCode}>
                📋
              </button>
            </div>
          </div>
        </header>

        <div className="lobby-content">
          <div className="players-section">
            <div className="section-header">
              <h2>Players ({players.length}/{roomSettings.maxPlayers})</h2>
              {isHost && (
                <span className="host-badge">👑 Host</span>
              )}
            </div>
            
            <div className="players-grid">
              {players.map((p, index) => (
                <div key={index} className={`player-card card ${p.name === player?.name ? 'current-player' : ''}`}>
                  <div className="player-avatar">
                    <div className="avatar-icon">🎨</div>
                    {p.name === gameData?.host && (
                      <div className="crown-icon">👑</div>
                    )}
                  </div>
                  <div className="player-info">
                    <div className="player-name">{p.name}</div>
                    <div className="player-status">
                      {p.ready ? '✅ Ready' : '⏳ Waiting'}
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Empty slots */}
              {Array.from({ length: roomSettings.maxPlayers - players.length }).map((_, index) => (
                <div key={`empty-${index}`} className="player-card card empty-slot">
                  <div className="empty-content">
                    <div className="empty-icon">👤</div>
                    <div className="empty-text">Waiting for player...</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isHost && (
            <div className="settings-section">
              <h2>Game Settings</h2>
              <div className="settings-grid">
                <div className="setting-item">
                  <label>Max Players</label>
                  <select 
                    value={roomSettings.maxPlayers}
                    onChange={(e) => updateRoomSettings('maxPlayers', parseInt(e.target.value))}
                    className="setting-select"
                  >
                    <option value={2}>2 Players</option>
                    <option value={4}>4 Players</option>
                    <option value={6}>6 Players</option>
                    <option value={8}>8 Players</option>
                  </select>
                </div>
                
                <div className="setting-item">
                  <label>Round Time</label>
                  <select 
                    value={roomSettings.roundTime}
                    onChange={(e) => updateRoomSettings('roundTime', parseInt(e.target.value))}
                    className="setting-select"
                  >
                    <option value={30}>30 seconds</option>
                    <option value={60}>60 seconds</option>
                    <option value={90}>90 seconds</option>
                    <option value={120}>2 minutes</option>
                  </select>
                </div>
                
                <div className="setting-item">
                  <label>Number of Rounds</label>
                  <select 
                    value={roomSettings.rounds}
                    onChange={(e) => updateRoomSettings('rounds', parseInt(e.target.value))}
                    className="setting-select"
                  >
                    <option value={3}>3 Rounds</option>
                    <option value={5}>5 Rounds</option>
                    <option value={7}>7 Rounds</option>
                    <option value={10}>10 Rounds</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="game-rules">
            <h3>How to Play</h3>
            <div className="rules-list">
              <div className="rule-item">
                <span className="rule-icon">🎨</span>
                <span>Draw the given prompt as accurately as possible</span>
              </div>
              <div className="rule-item">
                <span className="rule-icon">🤖</span>
                <span>AI evaluates your drawing for similarity and creativity</span>
              </div>
              <div className="rule-item">
                <span className="rule-icon">🏆</span>
                <span>Earn points based on accuracy and speed</span>
              </div>
              <div className="rule-item">
                <span className="rule-icon">⚡</span>
                <span>Compete across multiple rounds to win!</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lobby-actions">
          {isHost ? (
            <button 
              className={`btn btn-primary start-game-btn ${players.length < 1 ? 'disabled' : ''}`}
              onClick={handleStartGame}
              disabled={players.length < 1}
            >
              <span className="btn-icon">🚀</span>
              Start Game
              {players.length < 1 && <span className="btn-subtitle">Need at least 1 player</span>}
            </button>
          ) : (
            <div className="waiting-message">
              <div className="waiting-icon">⏳</div>
              <div className="waiting-text">Waiting for host to start the game...</div>
            </div>
          )}
          
          <button className="btn btn-secondary leave-btn" onClick={onLeaveRoom}>
            <span className="btn-icon">🚪</span>
            Leave Room
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameLobby;
