import React, { useState } from 'react';
import './HomePage.css';

const HomePage = ({ onJoinRoom, onCreateRoom }) => {
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState('');

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }
    if (!roomCode.trim()) {
      setError('Please enter a room code');
      return;
    }
    setError('');
    onJoinRoom(roomCode.toUpperCase(), playerName.trim());
  };

  const handleCreateRoom = (e) => {
    e.preventDefault();
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }
    setError('');
    onCreateRoom(playerName.trim());
  };

  const resetForms = () => {
    setShowJoinForm(false);
    setShowCreateForm(false);
    setError('');
    setRoomCode('');
  };

  return (
    <div className="home-page">
      <div className="main-container">
        <header className="app-header">
          <h1 className="app-title title-glow">GlowRush</h1>
          <p className="app-subtitle">Cyberpunk Drawing Battle Arena</p>
          <div className="title-effects">
            <div className="electric-bolt"></div>
            <div className="neon-ring"></div>
          </div>
        </header>

        <div className="home-content">
          {!showJoinForm && !showCreateForm ? (
            <div className="welcome-section fade-in">
              <div className="welcome-card card">
                <h2 className="welcome-title">Enter the Neon Arena</h2>
                <p className="welcome-text">
                  Join players worldwide in an AI-powered drawing battle. 
                  Create stunning neon art and compete for the highest scores!
                </p>
                
                <div className="player-input-section">
                  <label htmlFor="playerName" className="input-label">
                    Choose Your Codename
                  </label>
                  <input
                    id="playerName"
                    type="text"
                    className="input player-name-input"
                    placeholder="Enter your name..."
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    maxLength={20}
                  />
                </div>

                <div className="action-buttons">
                  <button 
                    className="btn btn-primary action-btn"
                    onClick={() => setShowCreateForm(true)}
                    disabled={!playerName.trim()}
                  >
                    <span className="btn-icon">⚡</span>
                    Create Room
                  </button>
                  
                  <button 
                    className="btn btn-secondary action-btn"
                    onClick={() => setShowJoinForm(true)}
                    disabled={!playerName.trim()}
                  >
                    <span className="btn-icon">🚀</span>
                    Join Room
                  </button>
                </div>
              </div>

              <div className="features-grid">
                <div className="feature-card card">
                  <div className="feature-icon">🎨</div>
                  <h3>AI-Powered Scoring</h3>
                  <p>Advanced neural networks evaluate your artistic skills</p>
                </div>
                
                <div className="feature-card card">
                  <div className="feature-icon">⚡</div>
                  <h3>Real-time Multiplayer</h3>
                  <p>Compete with players worldwide in live drawing battles</p>
                </div>
                
                <div className="feature-card card">
                  <div className="feature-icon">🌟</div>
                  <h3>Cyberpunk Style</h3>
                  <p>Immerse yourself in neon-lit futuristic aesthetics</p>
                </div>
              </div>
            </div>
          ) : showJoinForm ? (
            <div className="join-form-section slide-in-left">
              <div className="form-card card">
                <h2 className="form-title">Join Existing Room</h2>
                <form onSubmit={handleJoinRoom}>
                  <div className="form-group">
                    <label htmlFor="joinRoomCode" className="input-label">
                      Room Code
                    </label>
                    <input
                      id="joinRoomCode"
                      type="text"
                      className="input room-code-input"
                      placeholder="Enter 6-digit code..."
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                      maxLength={6}
                    />
                  </div>
                  
                  {error && <div className="error-message">{error}</div>}
                  
                  <div className="form-buttons">
                    <button type="submit" className="btn btn-primary">
                      Join Battle
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={resetForms}
                    >
                      Back
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="create-form-section slide-in-right">
              <div className="form-card card">
                <h2 className="form-title">Create New Room</h2>
                <form onSubmit={handleCreateRoom}>
                  <div className="create-info">
                    <p>You'll become the room host and can start the game when ready.</p>
                  </div>
                  
                  {error && <div className="error-message">{error}</div>}
                  
                  <div className="form-buttons">
                    <button type="submit" className="btn btn-primary">
                      Create Room
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={resetForms}
                    >
                      Back
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>

        <footer className="home-footer">
          <p className="footer-text">
            Powered by AI • Built for the Future • Made with ⚡
          </p>
        </footer>
      </div>
    </div>
  );
};

export default HomePage;
