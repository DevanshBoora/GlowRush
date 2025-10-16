import React, { useEffect, useRef } from 'react';
import './ParticleBackground.css';

const ParticleBackground = () => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const particlesRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = particlesRef.current;

    // Set canvas size
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Particle class
    class Particle {
      constructor() {
        this.reset();
        this.y = Math.random() * canvas.height;
        this.fadeDelay = Math.random() * 600;
        this.fadeStart = Date.now() + this.fadeDelay;
        this.fadingOut = false;
      }

      reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + Math.random() * 100;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.vy = Math.random() * -1 - 0.5;
        this.life = Math.random() * 3000 + 2000;
        this.birth = Date.now();
        this.size = Math.random() * 2 + 1;
        
        // Cyberpunk colors
        const colors = [
          'rgba(0, 255, 255, ',     // Cyan
          'rgba(255, 0, 255, ',     // Magenta
          'rgba(255, 255, 0, ',     // Yellow
          'rgba(57, 255, 20, ',     // Neon Green
          'rgba(255, 102, 0, ',     // Orange
          'rgba(0, 128, 255, ',     // Electric Blue
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
        
        this.fadingOut = false;
        this.fadeStart = Date.now() + Math.random() * 600;
      }

      update() {
        const now = Date.now();
        const age = now - this.birth;

        if (age > this.life) {
          this.reset();
          return;
        }

        this.x += this.vx;
        this.y += this.vy;

        // Fade in/out effect
        let opacity;
        if (now < this.fadeStart) {
          opacity = 0;
        } else if (!this.fadingOut && age < this.life * 0.8) {
          opacity = Math.min(1, (now - this.fadeStart) / 1000);
        } else {
          if (!this.fadingOut) {
            this.fadingOut = true;
          }
          opacity = Math.max(0, 1 - (age - this.life * 0.8) / (this.life * 0.2));
        }

        this.opacity = opacity;

        // Reset if particle goes off screen
        if (this.x < -10 || this.x > canvas.width + 10 || this.y < -10) {
          this.reset();
        }
      }

      draw() {
        if (this.opacity <= 0) return;

        ctx.save();
        
        // Create glow effect
        ctx.shadowColor = this.color + '1)';
        ctx.shadowBlur = this.size * 4;
        
        // Draw particle
        ctx.fillStyle = this.color + this.opacity + ')';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // Add extra glow
        ctx.shadowBlur = this.size * 8;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
      }
    }

    // Initialize particles
    const particleCount = Math.min(150, Math.floor((canvas.width * canvas.height) / 15000));
    particles.length = 0;
    
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    // Animation loop
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Update and draw particles
      particles.forEach(particle => {
        particle.update();
        particle.draw();
      });

      // Draw connecting lines between nearby particles
      drawConnections();

      animationRef.current = requestAnimationFrame(animate);
    };

    const drawConnections = () => {
      const maxDistance = 100;
      
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p1 = particles[i];
          const p2 = particles[j];
          
          if (p1.opacity <= 0 || p2.opacity <= 0) continue;
          
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < maxDistance) {
            const opacity = (1 - distance / maxDistance) * 0.3 * Math.min(p1.opacity, p2.opacity);
            
            ctx.save();
            ctx.strokeStyle = `rgba(0, 255, 255, ${opacity})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="particle-background"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: -1,
        pointerEvents: 'none'
      }}
    />
  );
};

export default ParticleBackground;
