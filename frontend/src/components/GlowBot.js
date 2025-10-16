import React, { useState, useEffect } from 'react';
import './GlowBot.css';

const GlowBot = ({ message, position = 'bottom-right' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (message && message !== currentMessage) {
      setIsAnimating(true);
      
      // Hide current message
      setIsVisible(false);
      
      setTimeout(() => {
        setCurrentMessage(message);
        setIsVisible(true);
        setIsAnimating(false);
      }, 300);
    }
  }, [message, currentMessage]);

  useEffect(() => {
    // Auto-hide message after 5 seconds
    if (isVisible && currentMessage) {
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [isVisible, currentMessage]);

  const handleBotClick = () => {
    setIsVisible(!isVisible);
  };

  return (
    <div className={`glowbot-container ${position}`}>
      {/* Message Bubble */}
      {currentMessage && (
        <div className={`message-bubble ${isVisible ? 'visible' : 'hidden'} ${isAnimating ? 'animating' : ''}`}>
          <div className="message-content">
            {currentMessage}
          </div>
          <div className="message-arrow"></div>
        </div>
      )}

      {/* GlowBot Avatar */}
      <div 
        className={`glowbot-avatar ${isAnimating ? 'pulsing' : ''}`}
        onClick={handleBotClick}
      >
        <div className="bot-core">
          <div className="bot-eye left-eye"></div>
          <div className="bot-eye right-eye"></div>
          <div className="bot-mouth"></div>
        </div>
        
        {/* Animated Rings */}
        <div className="bot-ring ring-1"></div>
        <div className="bot-ring ring-2"></div>
        <div className="bot-ring ring-3"></div>
        
        {/* Particle Effects */}
        <div className="bot-particles">
          {[...Array(8)].map((_, i) => (
            <div key={i} className={`bot-particle particle-${i}`}></div>
          ))}
        </div>
      </div>

      {/* Status Indicator */}
      <div className="bot-status">
        <div className="status-dot"></div>
      </div>
    </div>
  );
};

export default GlowBot;
