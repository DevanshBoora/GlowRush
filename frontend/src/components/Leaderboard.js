import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import './Leaderboard.css';

const Leaderboard = ({ gameData, onPlayAgain, onLeaveRoom }) => {
  const [showConfetti, setShowConfetti] = useState(false);
  const [animationPhase, setAnimationPhase] = useState('entering'); // entering, showing, leaving

  useEffect(() => {
    // Trigger confetti for winner
    if (gameData?.winner) {
      setShowConfetti(true);
      triggerConfetti();
    }

    // Animation sequence
    const timer1 = setTimeout(() => setAnimationPhase('showing'), 500);
    
    return () => {
      clearTimeout(timer1);
    };
  }, [gameData]);

  const triggerConfetti = () => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min, max) {
      return Math.random() * (max - min) + min;
    }

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);

      // Cyberpunk colors
      confetti(Object.assign({}, defaults, {
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        colors: ['#00ffff', '#ff00ff', '#ffff00', '#39ff14']
      }));
      
      confetti(Object.assign({}, defaults, {
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        colors: ['#ff6600', '#0080ff', '#ff1493']
      }));
    }, 250);
  };

  const getFinalStandings = () => {
    if (!gameData?.finalScores) return [];
    
    return Object.entries(gameData.finalScores)
      .map(([playerName, score]) => ({ playerName, score }))
      .sort((a, b) => b.score - a.score);
  };

  const getPositionSuffix = (position) => {
    if (position === 1) return 'st';
    if (position === 2) return 'nd';
    if (position === 3) return 'rd';
    return 'th';
  };

  const getPositionColor = (position) => {
    switch (position) {
      case 1: return 'var(--neon-yellow)';
      case 2: return 'var(--text-primary)';
      case 3: return 'var(--neon-orange)';
      default: return 'var(--neon-cyan)';
    }
  };

  const getPositionIcon = (position) => {
    switch (position) {
      case 1: return '👑';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return '🏅';
    }
  };

  const finalStandings = getFinalStandings();

  return (
    <div className={`leaderboard-page ${animationPhase}`}>
      <div className="main-container">
        {/* Header */}
        <header className="leaderboard-header">
          <div className="header-content">
            <h1 className="title-glow">Game Complete!</h1>
            <div className="game-summary">
              <div className="summary-item">
                <span className="summary-label">Total Rounds:</span>
                <span className="summary-value">{gameData?.totalRounds || 3}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Players:</span>
                <span className="summary-value">{finalStandings.length}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Winner:</span>
                <span className="summary-value winner-name">{gameData?.winner || 'Unknown'}</span>
              </div>
            </div>
          </div>
          
          {/* Winner Spotlight */}
          {gameData?.winner && (
            <div className="winner-spotlight">
              <div className="spotlight-content">
                <div className="winner-crown">👑</div>
                <h2 className="winner-title">Victory!</h2>
                <p className="winner-subtitle">{gameData.winner} dominates the neon arena!</p>
              </div>
              <div className="spotlight-effects">
                {[...Array(12)].map((_, i) => (
                  <div key={i} className={`spotlight-particle particle-${i}`}></div>
                ))}
              </div>
            </div>
          )}
        </header>

        {/* Final Standings */}
        <div className="standings-section">
          <h2 className="section-title">Final Standings</h2>
          
          <div className="podium-container">
            {finalStandings.slice(0, 3).map((player, index) => {
              const position = index + 1;
              return (
                <div 
                  key={player.playerName} 
                  className={`podium-place place-${position}`}
                  style={{ animationDelay: `${index * 0.2}s` }}
                >
                  <div className="podium-player">
                    <div className="player-avatar">
                      <span className="avatar-icon">{getPositionIcon(position)}</span>
                    </div>
                    <div className="player-info">
                      <div className="player-name">{player.playerName}</div>
                      <div className="player-score">{player.score} pts</div>
                    </div>
                  </div>
                  <div className="podium-base">
                    <div className="position-number" style={{ color: getPositionColor(position) }}>
                      {position}{getPositionSuffix(position)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full Rankings */}
          <div className="full-rankings">
            <h3>Complete Rankings</h3>
            <div className="rankings-list">
              {finalStandings.map((player, index) => {
                const position = index + 1;
                return (
                  <div 
                    key={player.playerName} 
                    className={`ranking-item ${position <= 3 ? 'top-three' : ''}`}
                    style={{ animationDelay: `${0.6 + index * 0.1}s` }}
                  >
                    <div className="rank-position">
                      <span className="rank-number" style={{ color: getPositionColor(position) }}>
                        #{position}
                      </span>
                      <span className="rank-icon">{getPositionIcon(position)}</span>
                    </div>
                    
                    <div className="rank-player">
                      <span className="rank-name">{player.playerName}</span>
                      {position === 1 && <span className="winner-badge">WINNER</span>}
                    </div>
                    
                    <div className="rank-score">
                      <span className="score-value">{player.score}</span>
                      <span className="score-label">points</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Game Statistics */}
        {gameData?.roundHistory && (
          <div className="stats-section">
            <h2 className="section-title">Game Statistics</h2>
            
            <div className="stats-grid">
              <div className="stat-card card">
                <h4>Best Round</h4>
                <div className="stat-content">
                  <div className="stat-value">{gameData.bestRound?.round || 1}</div>
                  <div className="stat-description">
                    Highest scoring round with {gameData.bestRound?.averageScore || 0} avg points
                  </div>
                </div>
              </div>
              
              <div className="stat-card card">
                <h4>Most Creative</h4>
                <div className="stat-content">
                  <div className="stat-value">{gameData.mostCreative || 'N/A'}</div>
                  <div className="stat-description">
                    Player with highest creativity scores
                  </div>
                </div>
              </div>
              
              <div className="stat-card card">
                <h4>Speed Demon</h4>
                <div className="stat-content">
                  <div className="stat-value">{gameData.fastestPlayer || 'N/A'}</div>
                  <div className="stat-description">
                    Fastest average drawing time
                  </div>
                </div>
              </div>
              
              <div className="stat-card card">
                <h4>AI Favorite</h4>
                <div className="stat-content">
                  <div className="stat-value">{gameData.aiFavorite || 'N/A'}</div>
                  <div className="stat-description">
                    Highest AI similarity scores
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="leaderboard-actions">
          <button className="btn btn-primary play-again-btn" onClick={onPlayAgain}>
            <span className="btn-icon">🔄</span>
            Play Again
          </button>
          
          <button className="btn btn-secondary share-btn" onClick={() => {
            // Share functionality could be implemented here
            navigator.clipboard.writeText(`I just played GlowRush and scored ${finalStandings.find(p => p.playerName === gameData?.currentPlayer)?.score || 0} points! 🎨⚡`);
          }}>
            <span className="btn-icon">📤</span>
            Share Results
          </button>
          
          <button className="btn btn-secondary leave-btn" onClick={onLeaveRoom}>
            <span className="btn-icon">🏠</span>
            Back to Menu
          </button>
        </div>

        {/* Footer */}
        <footer className="leaderboard-footer">
          <p className="footer-text">
            Thanks for playing GlowRush! ⚡ Your creativity lights up the digital world 🌟
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Leaderboard;
