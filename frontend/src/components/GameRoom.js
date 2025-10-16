import React, { useState, useEffect, useRef } from 'react';
import DrawingCanvas from './DrawingCanvas';
import './GameRoom.css';

// Generate fun, meaningful reference drawings
const generateReferenceDrawing = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  
  // Light, friendly background
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, 0, 300, 300);
  
  // Fun drawings to replicate with their names
  const drawings = [
    { name: 'house', draw: () => drawHouse(ctx) },
    { name: 'cat', draw: () => drawCat(ctx) },
    { name: 'sun', draw: () => drawSun(ctx) },
    { name: 'tree', draw: () => drawTree(ctx) },
    { name: 'car', draw: () => drawCar(ctx) },
    { name: 'flower', draw: () => drawFlower(ctx) },
    { name: 'fish', draw: () => drawFish(ctx) },
    { name: 'rocket', draw: () => drawRocket(ctx) }
  ];
  
  const randomDrawing = drawings[Math.floor(Math.random() * drawings.length)];
  randomDrawing.draw();
  
  return {
    image: canvas.toDataURL(),
    prompt: randomDrawing.name
  };
};

// Colorful outline drawing functions
const drawHouse = (ctx) => {
  ctx.lineWidth = 2;
  
  // House base (blue)
  ctx.strokeStyle = '#74b9ff';
  ctx.strokeRect(100, 150, 100, 80);
  
  // Roof (orange-red)
  ctx.strokeStyle = '#e17055';
  ctx.beginPath();
  ctx.moveTo(90, 150);
  ctx.lineTo(150, 100);
  ctx.lineTo(210, 150);
  ctx.closePath();
  ctx.stroke();
  
  // Roof shingle lines (orange-red)
  for (let i = 110; i < 150; i += 8) {
    ctx.beginPath();
    ctx.moveTo(95 + (i-110)*0.6, i);
    ctx.lineTo(205 - (i-110)*0.6, i);
    ctx.stroke();
  }
  
  // Door (purple)
  ctx.strokeStyle = '#6c5ce7';
  ctx.strokeRect(130, 180, 20, 50);
  ctx.beginPath();
  ctx.moveTo(130, 205);
  ctx.lineTo(150, 205);
  ctx.stroke();
  
  // Door handle (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(145, 205, 1, 0, Math.PI * 2);
  ctx.stroke();
  
  // Window (yellow)
  ctx.strokeStyle = '#fdcb6e';
  ctx.strokeRect(160, 170, 25, 25);
  ctx.beginPath();
  ctx.moveTo(172.5, 170);
  ctx.lineTo(172.5, 195);
  ctx.moveTo(160, 182.5);
  ctx.lineTo(185, 182.5);
  ctx.stroke();
  
  // Chimney (brown)
  ctx.strokeStyle = '#8b4513';
  ctx.strokeRect(175, 120, 15, 30);
  
  // Foundation line (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.moveTo(95, 230);
  ctx.lineTo(205, 230);
  ctx.stroke();
};

const drawCat = (ctx) => {
  ctx.lineWidth = 2;
  
  // Body outline (pink)
  ctx.strokeStyle = '#fd79a8';
  ctx.beginPath();
  ctx.arc(150, 180, 40, 0, Math.PI * 2);
  ctx.stroke();
  
  // Head outline (pink)
  ctx.beginPath();
  ctx.arc(150, 130, 30, 0, Math.PI * 2);
  ctx.stroke();
  
  // Ears (pink)
  ctx.beginPath();
  ctx.moveTo(130, 110);
  ctx.lineTo(140, 130);
  ctx.lineTo(120, 130);
  ctx.closePath();
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(170, 110);
  ctx.lineTo(180, 130);
  ctx.lineTo(160, 130);
  ctx.closePath();
  ctx.stroke();
  
  // Inner ear details (yellow)
  ctx.strokeStyle = '#fdcb6e';
  ctx.beginPath();
  ctx.moveTo(132, 118);
  ctx.lineTo(135, 125);
  ctx.lineTo(128, 125);
  ctx.closePath();
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(168, 118);
  ctx.lineTo(172, 125);
  ctx.lineTo(165, 125);
  ctx.closePath();
  ctx.stroke();
  
  // Eyes (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(140, 125, 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(160, 125, 3, 0, Math.PI * 2);
  ctx.stroke();
  
  // Nose (pink)
  ctx.strokeStyle = '#fd79a8';
  ctx.beginPath();
  ctx.moveTo(148, 135);
  ctx.lineTo(150, 138);
  ctx.lineTo(152, 135);
  ctx.closePath();
  ctx.stroke();
  
  // Mouth (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.moveTo(150, 138);
  ctx.lineTo(145, 142);
  ctx.moveTo(150, 138);
  ctx.lineTo(155, 142);
  ctx.stroke();
  
  // Whiskers (dark gray)
  ctx.beginPath();
  ctx.moveTo(120, 130);
  ctx.lineTo(105, 128);
  ctx.moveTo(120, 135);
  ctx.lineTo(105, 135);
  ctx.moveTo(180, 130);
  ctx.lineTo(195, 128);
  ctx.moveTo(180, 135);
  ctx.lineTo(195, 135);
  ctx.stroke();
  
  // Tail (pink)
  ctx.strokeStyle = '#fd79a8';
  ctx.beginPath();
  ctx.arc(190, 160, 20, 0, Math.PI);
  ctx.stroke();
  
  // Paws (brown)
  ctx.strokeStyle = '#8b4513';
  ctx.beginPath();
  ctx.arc(130, 215, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(170, 215, 8, 0, Math.PI * 2);
  ctx.stroke();
  
  // Body stripes (teal green)
  ctx.strokeStyle = '#00b894';
  ctx.beginPath();
  ctx.moveTo(130, 165);
  ctx.lineTo(170, 165);
  ctx.moveTo(135, 185);
  ctx.lineTo(165, 185);
  ctx.moveTo(140, 200);
  ctx.lineTo(160, 200);
  ctx.stroke();
};

const drawSun = (ctx) => {
  ctx.lineWidth = 2;
  
  // Sun center outline (yellow)
  ctx.strokeStyle = '#fdcb6e';
  ctx.beginPath();
  ctx.arc(150, 150, 40, 0, Math.PI * 2);
  ctx.stroke();
  
  // Sun rays (orange-red)
  ctx.strokeStyle = '#e17055';
  const rays = 12;
  for (let i = 0; i < rays; i++) {
    const angle = (i * Math.PI * 2) / rays;
    const isLong = i % 2 === 0;
    const length1 = isLong ? 50 : 45;
    const length2 = isLong ? 75 : 65;
    
    const x1 = 150 + Math.cos(angle) * length1;
    const y1 = 150 + Math.sin(angle) * length1;
    const x2 = 150 + Math.cos(angle) * length2;
    const y2 = 150 + Math.sin(angle) * length2;
    
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    
    // Add small decorative lines on long rays
    if (isLong) {
      const midX = 150 + Math.cos(angle) * 62;
      const midY = 150 + Math.sin(angle) * 62;
      const perpAngle = angle + Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(midX + Math.cos(perpAngle) * 3, midY + Math.sin(perpAngle) * 3);
      ctx.lineTo(midX - Math.cos(perpAngle) * 3, midY - Math.sin(perpAngle) * 3);
      ctx.stroke();
    }
  }
  
  // Eyes (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(135, 140, 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(165, 140, 3, 0, Math.PI * 2);
  ctx.stroke();
  
  // Smile (dark gray)
  ctx.beginPath();
  ctx.arc(150, 150, 15, 0, Math.PI);
  ctx.stroke();
  
  // Cheeks (pink)
  ctx.strokeStyle = '#fd79a8';
  ctx.beginPath();
  ctx.arc(125, 155, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(175, 155, 5, 0, Math.PI * 2);
  ctx.stroke();
};

const drawTree = (ctx) => {
  ctx.lineWidth = 2;
  
  // Trunk (brown)
  ctx.strokeStyle = '#8b4513';
  ctx.strokeRect(140, 180, 20, 60);
  
  // Trunk texture lines
  ctx.beginPath();
  ctx.moveTo(145, 185);
  ctx.lineTo(145, 235);
  ctx.moveTo(155, 185);
  ctx.lineTo(155, 235);
  ctx.stroke();
  
  // Main leaves (teal green)
  ctx.strokeStyle = '#00b894';
  ctx.beginPath();
  ctx.arc(150, 160, 50, 0, Math.PI * 2);
  ctx.stroke();
  
  // Left leaf cluster (teal green)
  ctx.beginPath();
  ctx.arc(130, 140, 35, 0, Math.PI * 2);
  ctx.stroke();
  
  // Right leaf cluster (teal green)
  ctx.beginPath();
  ctx.arc(170, 140, 35, 0, Math.PI * 2);
  ctx.stroke();
  
  // Leaf details (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  // Main leaf veins
  ctx.moveTo(150, 120);
  ctx.lineTo(150, 200);
  ctx.moveTo(120, 160);
  ctx.lineTo(180, 160);
  // Side leaf veins
  ctx.moveTo(130, 115);
  ctx.lineTo(130, 165);
  ctx.moveTo(170, 115);
  ctx.lineTo(170, 165);
  ctx.stroke();
};

const drawCar = (ctx) => {
  ctx.lineWidth = 2;
  
  // Car body (orange-red)
  ctx.strokeStyle = '#e17055';
  ctx.strokeRect(80, 180, 140, 40);
  
  // Car top (orange-red)
  ctx.strokeRect(110, 150, 80, 30);
  
  // Car details (orange-red)
  ctx.beginPath();
  ctx.moveTo(90, 190);
  ctx.lineTo(210, 190);
  ctx.moveTo(90, 210);
  ctx.lineTo(210, 210);
  ctx.stroke();
  
  // Wheels (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(110, 220, 15, 0, Math.PI * 2);
  ctx.stroke();
  
  ctx.beginPath();
  ctx.arc(190, 220, 15, 0, Math.PI * 2);
  ctx.stroke();
  
  // Wheel centers
  ctx.beginPath();
  ctx.arc(110, 220, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(190, 220, 5, 0, Math.PI * 2);
  ctx.stroke();
  
  // Windows (light blue)
  ctx.strokeStyle = '#74b9ff';
  ctx.strokeRect(120, 160, 25, 15);
  ctx.strokeRect(155, 160, 25, 15);
  
  // Window divider
  ctx.beginPath();
  ctx.moveTo(147.5, 160);
  ctx.lineTo(147.5, 175);
  ctx.stroke();
  
  // Headlights (yellow)
  ctx.strokeStyle = '#fdcb6e';
  ctx.beginPath();
  ctx.arc(225, 195, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(225, 205, 8, 0, Math.PI * 2);
  ctx.stroke();
};

const drawFlower = (ctx) => {
  ctx.lineWidth = 2;
  
  // Stem (teal green)
  ctx.strokeStyle = '#00b894';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, 240);
  ctx.lineTo(150, 160);
  ctx.stroke();
  
  // Leaves on stem
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(150, 200);
  ctx.lineTo(135, 190);
  ctx.moveTo(150, 200);
  ctx.lineTo(165, 190);
  ctx.stroke();
  
  // Petals (pink)
  ctx.strokeStyle = '#fd79a8';
  const petals = 6;
  for (let i = 0; i < petals; i++) {
    const angle = (i * Math.PI * 2) / petals;
    const x = 150 + Math.cos(angle) * 25;
    const y = 140 + Math.sin(angle) * 25;
    
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.stroke();
  }
  
  // Center (yellow)
  ctx.strokeStyle = '#fdcb6e';
  ctx.beginPath();
  ctx.arc(150, 140, 12, 0, Math.PI * 2);
  ctx.stroke();
  
  // Center details (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(150, 140, 6, 0, Math.PI * 2);
  ctx.stroke();
};

const drawFish = (ctx) => {
  ctx.lineWidth = 2;
  
  // Body (light blue)
  ctx.strokeStyle = '#74b9ff';
  ctx.beginPath();
  ctx.arc(150, 150, 40, 0, Math.PI * 2);
  ctx.stroke();
  
  // Body scales
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(130 + i * 10, 140);
    ctx.arc(130 + i * 10, 140, 5, 0, Math.PI);
    ctx.moveTo(130 + i * 10, 160);
    ctx.arc(130 + i * 10, 160, 5, 0, Math.PI);
  }
  ctx.stroke();
  
  // Tail (blue)
  ctx.strokeStyle = '#0984e3';
  ctx.beginPath();
  ctx.moveTo(110, 150);
  ctx.lineTo(80, 130);
  ctx.lineTo(80, 170);
  ctx.closePath();
  ctx.stroke();
  
  // Eye (dark gray)
  ctx.strokeStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(165, 140, 5, 0, Math.PI * 2);
  ctx.stroke();
  
  // Eye pupil
  ctx.beginPath();
  ctx.arc(165, 140, 2, 0, Math.PI * 2);
  ctx.stroke();
  
  // Top fin (blue)
  ctx.strokeStyle = '#0984e3';
  ctx.beginPath();
  ctx.moveTo(150, 110);
  ctx.lineTo(140, 90);
  ctx.lineTo(160, 90);
  ctx.closePath();
  ctx.stroke();
  
  // Bottom fin
  ctx.beginPath();
  ctx.moveTo(150, 190);
  ctx.lineTo(140, 210);
  ctx.lineTo(160, 210);
  ctx.closePath();
  ctx.stroke();
};

const drawRocket = (ctx) => {
  ctx.lineWidth = 2;
  
  // Rocket body (orange-red)
  ctx.strokeStyle = '#e17055';
  ctx.strokeRect(130, 120, 40, 100);
  
  // Body details
  ctx.beginPath();
  ctx.moveTo(135, 140);
  ctx.lineTo(165, 140);
  ctx.moveTo(135, 160);
  ctx.lineTo(165, 160);
  ctx.moveTo(135, 180);
  ctx.lineTo(165, 180);
  ctx.moveTo(135, 200);
  ctx.lineTo(165, 200);
  ctx.stroke();
  
  // Rocket tip (purple)
  ctx.strokeStyle = '#6c5ce7';
  ctx.beginPath();
  ctx.moveTo(130, 120);
  ctx.lineTo(150, 80);
  ctx.lineTo(170, 120);
  ctx.closePath();
  ctx.stroke();
  
  // Window (light blue)
  ctx.strokeStyle = '#74b9ff';
  ctx.beginPath();
  ctx.arc(150, 140, 12, 0, Math.PI * 2);
  ctx.stroke();
  
  // Window cross
  ctx.beginPath();
  ctx.moveTo(138, 140);
  ctx.lineTo(162, 140);
  ctx.moveTo(150, 128);
  ctx.lineTo(150, 152);
  ctx.stroke();
  
  // Flames (yellow)
  ctx.strokeStyle = '#fdcb6e';
  ctx.beginPath();
  ctx.moveTo(135, 220);
  ctx.lineTo(145, 250);
  ctx.lineTo(155, 250);
  ctx.lineTo(165, 220);
  ctx.closePath();
  ctx.stroke();
  
  // Inner flame (orange-red)
  ctx.strokeStyle = '#e17055';
  ctx.beginPath();
  ctx.moveTo(140, 220);
  ctx.lineTo(150, 240);
  ctx.lineTo(160, 220);
  ctx.closePath();
  ctx.stroke();
  
  // Side fins (purple)
  ctx.strokeStyle = '#6c5ce7';
  ctx.beginPath();
  ctx.moveTo(130, 200);
  ctx.lineTo(115, 210);
  ctx.lineTo(130, 220);
  ctx.closePath();
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(170, 200);
  ctx.lineTo(185, 210);
  ctx.lineTo(170, 220);
  ctx.closePath();
  ctx.stroke();
};

const GameRoom = ({ roomCode, player, gameData, onSubmitDrawing, onSubmitGuess, onLeaveRoom, socket }) => {
  const [currentPhase, setCurrentPhase] = useState('drawing');
  const [timeLeft, setTimeLeft] = useState(999999); // Unlimited time for testing
  const [referenceData] = useState(() => generateReferenceDrawing());
  const [referenceDrawing, setReferenceDrawing] = useState(referenceData.image);
  const [currentPrompt, setCurrentPrompt] = useState(referenceData.prompt);
  const [similarityScore, setSimilarityScore] = useState(0);
  const [submissions, setSubmissions] = useState([]);
  const [roundResults, setRoundResults] = useState(null);
  const [gameStats, setGameStats] = useState({
    currentRound: 1,
    totalRounds: 999, // Unlimited rounds for testing
    scores: {}
  });
  const [testingMode] = useState(true); // Enable testing mode
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [countdown, setCountdown] = useState(50);
  const [progress, setProgress] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);
  const canvasRef = useRef(null);
  const countdownRef = useRef(null);

  useEffect(() => {
    if (socket) {
      socket.on('phaseChanged', (data) => {
        setCurrentPhase(data.phase);
        setTimeLeft(data.timeLeft || 60);
        if (data.phase === 'drawing') {
          const newReferenceData = generateReferenceDrawing();
          setReferenceDrawing(newReferenceData.image);
          setCurrentPrompt(newReferenceData.prompt);
          setIsSubmitted(false);
          setSimilarityScore(0);
        }
      });

      socket.on('timeUpdate', (data) => {
        setTimeLeft(data.timeLeft);
      });

      socket.on('drawingSubmitted', (data) => {
        setSubmissions(prev => [...prev, data]);
      });

      socket.on('roundResults', (data) => {
        setRoundResults(data);
        setCurrentPhase('results');
      });

      socket.on('gameStats', (data) => {
        setGameStats(data);
      });

      return () => {
        socket.off('phaseChanged');
        socket.off('timeUpdate');
        socket.off('drawingSubmitted');
        socket.off('roundResults');
        socket.off('gameStats');
      };
    }
  }, [socket]);

  const handleDrawingChange = (drawingData) => {
    // Deep mode: do not analyze on every stroke; analysis happens on submit
    // Keep this hook to capture the latest image if needed later.
  };

  const calculateSimilarity = async (drawingData) => {
    try {
      // Deep analysis on submit
      console.log('🤖 Running deep AI analysis for prompt:', currentPrompt);
      
      const response = await fetch('http://localhost:5000/api/ai/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: drawingData,
          prompt: currentPrompt, // Use the actual current prompt
          playerName: 'Player',
          referenceImage: referenceDrawing // pass current reference for direct comparison
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('🎯 AI Result:', result);
        setSimilarityScore(result.similarity);
        
        // Show AI feedback in console for debugging
        console.log(`AI Feedback: ${result.feedback}`);
        if (result.analysis) {
          console.log('AI Analysis:', result.analysis);
        }
      } else {
        console.error('AI service error:', response.status);
        setSimilarityScore(0);
      }
    } catch (error) {
      console.error('Error calculating similarity:', error);
      setSimilarityScore(0);
    }
  };

  const startCountdown = (seconds = 50) => {
    setCountdown(seconds);
    setProgress(0);
    if (countdownRef.current) clearInterval(countdownRef.current);
    const total = seconds;
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        const next = prev - 1;
        setProgress(Math.min(100, Math.round(((total - next) / total) * 100)));
        if (next <= 0) {
          clearInterval(countdownRef.current);
          countdownRef.current = null;
        }
        return next;
      });
    }, 1000);
  };

  const stopCountdown = () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = null;
    setAnalyzing(false);
    setProgress(100);
  };

  const submitDrawing = async () => {
    if (!canvasRef.current || aiBusy) return;
    setIsSubmitted(true);
    setAiBusy(true);
    setAnalyzing(true);
    startCountdown(50);

    const canvas = canvasRef.current.getCanvas();
    const drawingData = canvas.toDataURL();

    try {
      await calculateSimilarity(drawingData);
      stopCountdown();
    } catch (e) {
      stopCountdown();
    } finally {
      setAiBusy(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="game-room-playful">
      {analyzing && (
        <div className="analyzing-overlay">
          <div className="analyzing-card">
            <div className="analyzing-title">Analyzing your drawing</div>
            <div className="analyzing-timer">{Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}</div>
            <div className="analyzing-progress">
              <div className="analyzing-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="analyzing-note">This can take up to 50 seconds.</div>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="game-header">
        <div className="header-left">
          <h1 className="game-title">Drawing Phase</h1>
          {!testingMode && (
            <div className="round-info">Round {gameStats.currentRound} of {gameStats.totalRounds}</div>
          )}
          {testingMode && (
            <div className="round-info">Free Drawing Mode</div>
          )}
        </div>
        
        {!testingMode && (
          <div className="timer-display">
            <div className="timer-icon">•</div>
            <div className="timer-text">{formatTime(timeLeft)}</div>
          </div>
        )}
        {testingMode && (
          <div className="timer-display">
            <div className="timer-icon">🔧</div>
            <div className="timer-text">Testing Mode</div>
          </div>
        )}
        
        <div className="header-right">
          <div className="room-display">Room {roomCode}</div>
          <button className="leave-button" onClick={onLeaveRoom}>Leave</button>
        </div>
      </div>

      {/* Main Content */}
      <div className="game-content">
        <div className="content-wrapper">
          
          {/* Main Drawing Area */}
          <div className="main-drawing-area">
            <div className="drawing-header">
              <h2 className="main-title">Your Drawing</h2>
              <div className="similarity-badge">
                <span className="similarity-text">{similarityScore}% match</span>
                <div className="similarity-bar-small">
                  <div 
                    className="similarity-fill-small" 
                    style={{ width: `${similarityScore}%` }}
                  ></div>
                </div>
              </div>
            </div>
            
            <div className="canvas-container">
              <div className="canvas-wrapper">
                <DrawingCanvas 
                  ref={canvasRef}
                  onDrawingChange={handleDrawingChange}
                  width={700}
                  height={450}
                />
              </div>
              
              {/* Drawing tools are now handled by the DrawingCanvas component */}
              <div className="drawing-tools"></div>
            </div>
            
            <div className="canvas-actions">
              <div className="action-buttons">
                <button className="clear-button">Clear</button>
              </div>
              <button 
                className={`submit-button ${isSubmitted ? 'submitted' : ''}`}
                onClick={submitDrawing}
                disabled={isSubmitted}
              >
                {isSubmitted ? 'Submitted' : 'Submit Drawing'}
              </button>
            </div>
          </div>

          {/* Sidebar */}
          <div className="sidebar">
            {/* Reference Section */}
            <div className="reference-card">
              <div className="card-header">
                <h2>Reference</h2>
              </div>
              <div className="reference-image-container">
                <img 
                  src={referenceDrawing} 
                  alt="Drawing to copy" 
                  className="reference-img"
                />
              </div>
              <div className="reference-hint">
                Copy this drawing
              </div>
            </div>

            {/* Tips Section */}
            <div className="tools-card">
              <div className="card-header">
                <h2>Tips</h2>
              </div>
              <div className="tips-content">
                <div className="tip-item">
                  <span className="tip-emoji">•</span>
                  <span>Use contrasting colors</span>
                </div>
                <div className="tip-item">
                  <span className="tip-emoji">•</span>
                  <span>Focus on main shapes</span>
                </div>
                <div className="tip-item">
                  <span className="tip-emoji">•</span>
                  <span>Match proportions</span>
                </div>
                <div className="tip-item">
                  <span className="tip-emoji">•</span>
                  <span>Pay attention to details</span>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default GameRoom;
