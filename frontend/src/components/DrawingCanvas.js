  import React, { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import './DrawingCanvas.css';

const DrawingCanvas = forwardRef(({ 
  onDrawingChange, 
  disabled = false, 
  prompt = '',
  timeLeft = 0,
  showDrawing = null 
}, ref) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState(12);
  const [brushColor, setBrushColor] = useState('#2d3436');
  const [tool, setTool] = useState('brush'); // brush, eraser, fill
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  // Expose imperative methods to parent (e.g., GameRoom)
  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    toDataURL: () => (canvasRef.current ? canvasRef.current.toDataURL() : null)
  }), []);

  const colors = [
    '#2d3436', // Dark Gray (AI stroke color)
    '#74b9ff', // Light Blue (AI house/fish/rocket)
    '#e17055', // Orange-Red (AI roof/car/rocket)
    '#6c5ce7', // Purple (AI door/rocket tip)
    '#fdcb6e', // Yellow (AI window/sun/flower center)
    '#fd79a8', // Pink (AI cat/flower petals)
    '#00b894', // Teal Green (AI tree/flower stem)
    '#8b4513', // Brown (AI tree trunk)
    '#0984e3', // Blue (AI fish tail/fins)
    '#000000', // Black
    '#FFFFFF', // White
  ];

  const brushSizes = [4, 8, 12, 16]; // Added more size options


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    
    // Set canvas style for crisp lines
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.imageSmoothingEnabled = true;
    
    // Clear canvas to allow CSS background to show through
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // If showing a drawing, display it
    if (showDrawing) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = showDrawing;
    }
  }, [showDrawing]);

  const drawGrid = (ctx, width, height) => {
    const gridSize = 20;
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  };

  const getMousePos = useCallback((e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }, []);

  const getTouchPos = useCallback((e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    return {
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top
    };
  }, []);

  const startDrawing = useCallback((pos) => {
    if (disabled) return;
    setIsDrawing(true);
    setLastPos(pos);
  }, [disabled]);

  const draw = useCallback((pos) => {
    if (!isDrawing || disabled) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    
    // Scale coordinates for high DPI displays
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    // Set composite operation and style for eraser vs brush
    ctx.globalCompositeOperation = 'source-over';
    
    if (tool === 'eraser') {
      ctx.strokeStyle = '#ffffff'; // White color to match background
    } else {
      ctx.strokeStyle = brushColor;
    }
    
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw line
    ctx.beginPath();
    ctx.moveTo(lastPos.x * scaleX, lastPos.y * scaleY);
    ctx.lineTo(pos.x * scaleX, pos.y * scaleY);
    ctx.stroke();

    setLastPos(pos);

    // Emit drawing change
    if (onDrawingChange) {
      const imageData = canvas.toDataURL();
      onDrawingChange(imageData);
    }
  }, [isDrawing, disabled, tool, brushColor, brushSize, lastPos, onDrawingChange]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
    
    // Trigger real-time AI analysis after each stroke
    if (onDrawingChange) {
      const canvas = canvasRef.current;
      const imageData = canvas.toDataURL();
      onDrawingChange(imageData);
    }
  }, [onDrawingChange]);

  // Mouse events
  const handleMouseDown = (e) => {
    const pos = getMousePos(e);
    startDrawing(pos);
  };

  const handleMouseMove = (e) => {
    const pos = getMousePos(e);
    draw(pos);
  };

  const handleMouseUp = () => {
    stopDrawing();
  };

  // Touch events
  const handleTouchStart = (e) => {
    e.preventDefault();
    const pos = getTouchPos(e);
    startDrawing(pos);
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    const pos = getTouchPos(e);
    draw(pos);
  };

  const handleTouchEnd = (e) => {
    e.preventDefault();
    stopDrawing();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Clear the entire canvas to show CSS background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (onDrawingChange) {
      const imageData = canvas.toDataURL();
      onDrawingChange(imageData);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="drawing-canvas-container">
      {prompt && (
        <div className="canvas-header">
          <div className="prompt-display">
            <span className="prompt-label">Draw:</span>
            <span className="prompt-text">{prompt}</span>
          </div>
          {timeLeft > 0 && (
            <div className={`timer-display ${timeLeft <= 10 ? 'timer-warning' : ''}`}>
              <span className="timer-icon">⏱️</span>
              <span className="timer-text">{formatTime(timeLeft)}</span>
            </div>
          )}
        </div>
      )}

      <div className="canvas-workspace">
        <div className="canvas-container">
          <canvas
            ref={canvasRef}
            className={`drawing-canvas ${disabled ? 'disabled' : ''}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          />
          {disabled && (
            <div className="canvas-overlay">
              <div className="overlay-message">
                {showDrawing ? 'Viewing Drawing' : 'Drawing Disabled'}
              </div>
            </div>
          )}
        </div>

        {!disabled && (
          <div className="canvas-controls">
            <div className="tool-section">
              <h4 className="section-title">Tools</h4>
              <div className="tool-buttons">
                <button
                  className={`tool-btn ${tool === 'brush' ? 'active' : ''}`}
                  onClick={() => setTool('brush')}
                >
                  <span className="tool-icon">🖌️</span>
                  Brush
                </button>
                <button
                  className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`}
                  onClick={() => setTool('eraser')}
                >
                  <span className="tool-icon">🧹</span>
                  Eraser
                </button>
              </div>
            </div>

            <div className="color-section">
              <h4 className="section-title">COLOR</h4>
              <div className="color-palette">
                {colors.map((color) => (
                  <button
                    key={color}
                    className={`color-btn ${brushColor === color ? 'active' : ''}`}
                    style={{ 
                      backgroundColor: color,
                      border: color === '#FFFFFF' ? '1px solid #ccc' : 'none',
                      boxShadow: brushColor === color ? '0 0 0 2px #fff, 0 0 0 4px #007bff' : 'none'
                    }}
                    onClick={() => {
                      setBrushColor(color);
                      setTool('brush');
                    }}
                    title={color}
                  />
                ))}
              </div>
            </div>

            <div className="size-section">
              <h4 className="section-title">SIZE</h4>
              <div className="size-controls">
                {brushSizes.map((size) => (
                  <button
                    key={size}
                    className={`size-btn ${brushSize === size ? 'active' : ''}`}
                    onClick={() => setBrushSize(size)}
                  >
                    <div 
                      className="size-preview"
                      style={{
                        width: `${Math.min(size, 20)}px`,
                        height: `${Math.min(size, 20)}px`,
                        backgroundColor: brushColor
                      }}
                    />
                    {size}px
                  </button>
                ))}
              </div>
            </div>

            <div className="action-section">
              <button className="btn btn-secondary clear-btn" onClick={clearCanvas}>
                <span className="btn-icon">🗑️</span>
                Clear Canvas
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default DrawingCanvas;
