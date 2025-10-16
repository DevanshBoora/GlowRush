const crypto = require('crypto');

// Generate a unique 6-character room code
function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Validate player name
function validatePlayerName(name) {
  if (!name || typeof name !== 'string') {
    return false;
  }
  
  const trimmed = name.trim();
  
  // Check length (2-20 characters)
  if (trimmed.length < 2 || trimmed.length > 20) {
    return false;
  }
  
  // Check for valid characters (letters, numbers, spaces, basic punctuation)
  const validPattern = /^[a-zA-Z0-9\s\-_\.]+$/;
  if (!validPattern.test(trimmed)) {
    return false;
  }
  
  // Check for inappropriate content (basic filter)
  const inappropriateWords = [
    'admin', 'moderator', 'bot', 'system', 'null', 'undefined',
    // Add more as needed
  ];
  
  const lowerName = trimmed.toLowerCase();
  for (const word of inappropriateWords) {
    if (lowerName.includes(word)) {
      return false;
    }
  }
  
  return true;
}

// Sanitize user input
function sanitizeInput(input) {
  if (!input || typeof input !== 'string') {
    return '';
  }
  
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .substring(0, 100); // Limit length
}

// Generate a random drawing prompt
function generatePrompt() {
  const prompts = [
    // Animals
    'cat', 'dog', 'elephant', 'lion', 'tiger', 'bear', 'rabbit', 'mouse',
    'bird', 'fish', 'butterfly', 'bee', 'spider', 'snake', 'frog', 'turtle',
    
    // Objects
    'house', 'car', 'bicycle', 'airplane', 'boat', 'train', 'bus', 'truck',
    'computer', 'phone', 'book', 'pen', 'chair', 'table', 'bed', 'door',
    'window', 'clock', 'lamp', 'mirror', 'key', 'lock', 'umbrella', 'bag',
    
    // Nature
    'tree', 'flower', 'grass', 'mountain', 'river', 'ocean', 'cloud', 'sun',
    'moon', 'star', 'rainbow', 'lightning', 'fire', 'ice', 'snow', 'rain',
    
    // Food
    'apple', 'banana', 'orange', 'grape', 'strawberry', 'pizza', 'hamburger',
    'cake', 'ice cream', 'cookie', 'bread', 'cheese', 'coffee', 'tea',
    
    // Body parts
    'eye', 'hand', 'foot', 'face', 'smile', 'heart',
    
    // Shapes and symbols
    'circle', 'square', 'triangle', 'diamond', 'arrow', 'cross', 'checkmark',
    
    // Musical instruments
    'guitar', 'piano', 'drum', 'violin', 'trumpet',
    
    // Sports
    'ball', 'soccer', 'basketball', 'tennis', 'baseball',
    
    // Clothing
    'hat', 'shoe', 'shirt', 'pants', 'dress', 'glasses', 'watch'
  ];
  
  return prompts[Math.floor(Math.random() * prompts.length)];
}

// Calculate score based on various factors
function calculateScore(aiSimilarity, timeBonus, creativityBonus = 0) {
  // Base score from AI similarity (0-70 points)
  const baseScore = Math.round(aiSimilarity * 0.7);
  
  // Time bonus (0-20 points based on speed)
  const timeScore = Math.min(20, timeBonus);
  
  // Creativity bonus (0-10 points)
  const creativityScore = Math.min(10, creativityBonus);
  
  return Math.max(0, baseScore + timeScore + creativityScore);
}

// Calculate time bonus based on submission time
function calculateTimeBonus(submissionTime, maxTime) {
  if (submissionTime >= maxTime) {
    return 0;
  }
  
  // Linear decrease from 20 to 0 points
  const ratio = 1 - (submissionTime / maxTime);
  return Math.round(ratio * 20);
}

// Generate unique session ID
function generateSessionId() {
  return crypto.randomBytes(16).toString('hex');
}

// Hash password (for future user accounts)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return { salt, hash };
}

// Verify password
function verifyPassword(password, salt, hash) {
  const verifyHash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return hash === verifyHash;
}

// Rate limiting helper
function createRateLimiter(windowMs, maxRequests) {
  const requests = new Map();
  
  return (identifier) => {
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Clean old entries
    for (const [key, timestamps] of requests.entries()) {
      const validTimestamps = timestamps.filter(t => t > windowStart);
      if (validTimestamps.length === 0) {
        requests.delete(key);
      } else {
        requests.set(key, validTimestamps);
      }
    }
    
    // Check current identifier
    const userRequests = requests.get(identifier) || [];
    const recentRequests = userRequests.filter(t => t > windowStart);
    
    if (recentRequests.length >= maxRequests) {
      return false; // Rate limit exceeded
    }
    
    // Add current request
    recentRequests.push(now);
    requests.set(identifier, recentRequests);
    
    return true; // Request allowed
  };
}

// Format time duration
function formatDuration(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

// Validate image data URL
function validateImageDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') {
    return false;
  }
  
  // Check if it's a valid data URL
  const dataUrlPattern = /^data:image\/(png|jpeg|jpg|gif|webp);base64,/;
  if (!dataUrlPattern.test(dataUrl)) {
    return false;
  }
  
  // Check size (rough estimate)
  const base64Data = dataUrl.split(',')[1];
  if (!base64Data) {
    return false;
  }
  
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
  
  return sizeInBytes <= maxSizeInBytes;
}

// Generate random color for player avatars
function generatePlayerColor(playerId) {
  const colors = [
    '#00ffff', '#ff00ff', '#ffff00', '#39ff14', 
    '#ff6600', '#0080ff', '#ff1493', '#00ff80'
  ];
  
  // Use player ID to generate consistent color
  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = ((hash << 5) - hash + playerId.charCodeAt(i)) & 0xffffffff;
  }
  
  return colors[Math.abs(hash) % colors.length];
}

// Shuffle array (Fisher-Yates algorithm)
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Deep clone object
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  
  if (obj instanceof Date) {
    return new Date(obj.getTime());
  }
  
  if (obj instanceof Array) {
    return obj.map(item => deepClone(item));
  }
  
  if (typeof obj === 'object') {
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = deepClone(obj[key]);
      }
    }
    return cloned;
  }
  
  return obj;
}

// Debounce function
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Throttle function
function throttle(func, limit) {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

module.exports = {
  generateRoomCode,
  validatePlayerName,
  sanitizeInput,
  generatePrompt,
  calculateScore,
  calculateTimeBonus,
  generateSessionId,
  hashPassword,
  verifyPassword,
  createRateLimiter,
  formatDuration,
  validateImageDataUrl,
  generatePlayerColor,
  shuffleArray,
  deepClone,
  debounce,
  throttle
};
