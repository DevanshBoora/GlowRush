const { generatePrompt, calculateScore } = require('./utils');

class GameManager {
  constructor(io, roomManager) {
    this.io = io;
    this.roomManager = roomManager;
    this.activeGames = new Map();
    this.gameTimers = new Map();
    
    // Drawing prompts for the game
    this.prompts = [
      'cat', 'dog', 'house', 'car', 'tree', 'flower', 'sun', 'moon', 'star', 'heart',
      'apple', 'banana', 'pizza', 'hamburger', 'cake', 'ice cream', 'coffee', 'book',
      'computer', 'phone', 'guitar', 'piano', 'bicycle', 'airplane', 'boat', 'train',
      'elephant', 'lion', 'bird', 'fish', 'butterfly', 'spider', 'snake', 'frog',
      'mountain', 'ocean', 'forest', 'desert', 'rainbow', 'cloud', 'lightning', 'fire',
      'chair', 'table', 'bed', 'door', 'window', 'clock', 'lamp', 'mirror', 'key',
      'shoe', 'hat', 'glasses', 'watch', 'ring', 'necklace', 'backpack', 'umbrella'
    ];
  }

  async startGame(roomCode) {
    const room = this.roomManager.getRoom(roomCode);
    if (!room) {
      throw new Error('Room not found');
    }

    if (room.players.length < 2) {
      throw new Error('Need at least 2 players to start');
    }

    // Initialize game state for testing (no rounds/timers)
    const gameState = {
      roomCode,
      currentRound: 1,
      totalRounds: 999, // Unlimited rounds for testing
      phase: 'drawing', // Always stay in drawing phase
      currentPrompt: this.getRandomPrompt(),
      timeLeft: 999999, // Unlimited time for testing
      submissions: new Map(), // playerId -> drawing data
      guesses: new Map(), // playerId -> guesses array
      scores: new Map(), // playerId -> total score
      roundHistory: [],
      startTime: new Date(),
      testingMode: true // Flag for testing mode
    };

    // Initialize player scores
    room.players.forEach(player => {
      gameState.scores.set(player.id, 0);
    });

    this.activeGames.set(roomCode, gameState);
    this.roomManager.updateGameState(roomCode, 'playing');

    // Notify players game started
    this.io.to(roomCode).emit('gameStarted', {
      currentRound: gameState.currentRound,
      totalRounds: gameState.totalRounds,
      currentPrompt: gameState.currentPrompt,
      timeLeft: gameState.timeLeft
    });

    // Start drawing phase
    await this.startDrawingPhase(roomCode);
  }

  async startDrawingPhase(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    gameState.phase = 'drawing';
    gameState.submissions.clear();
    gameState.timeLeft = this.roomManager.getRoom(roomCode).settings.roundTime;

    this.io.to(roomCode).emit('phaseChanged', {
      phase: 'drawing',
      currentPrompt: gameState.currentPrompt,
      timeLeft: gameState.timeLeft,
      round: gameState.currentRound
    });

    // Timer disabled for testing - no automatic phase progression
    // this.startPhaseTimer(roomCode, gameState.timeLeft, () => {
    //   this.endDrawingPhase(roomCode);
    // });
  }

  async submitDrawing(roomCode, playerId, playerName, drawingData) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState || gameState.phase !== 'drawing') {
      throw new Error('Not in drawing phase');
    }

    // Store drawing submission
    gameState.submissions.set(playerId, {
      playerId,
      playerName,
      drawingData,
      submittedAt: new Date(),
      prompt: gameState.currentPrompt
    });

    // Notify room about submission
    this.io.to(roomCode).emit('drawingSubmitted', {
      playerName,
      submissionCount: gameState.submissions.size,
      totalPlayers: this.roomManager.getRoom(roomCode).players.length
    });

    // Testing mode - don't auto-end phase when all players submit
    // if (gameState.submissions.size >= room.players.length) {
    //   this.clearPhaseTimer(roomCode);
    //   await this.endDrawingPhase(roomCode);
    // }
    
    console.log(`Drawing submitted by ${playerName}. Total submissions: ${gameState.submissions.size}/${this.roomManager.getRoom(roomCode).players.length}`);
  }

  async endDrawingPhase(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    // Testing mode - stay in drawing phase, no automatic progression
    console.log('Drawing phase ended - staying in drawing mode for testing');
    
    // Optional: Move to guessing phase if there are submissions (disabled for testing)
    // if (gameState.submissions.size > 0) {
    //   await this.startGuessingPhase(roomCode);
    // } else {
    //   // No submissions, skip to next round or end game
    //   await this.nextRound(roomCode);
    // }
  }

  async startGuessingPhase(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    gameState.phase = 'guessing';
    gameState.guesses.clear();
    gameState.timeLeft = 90; // 90 seconds for guessing

    // Prepare drawings for guessing (without revealing authors)
    const drawings = Array.from(gameState.submissions.values()).map(submission => ({
      id: submission.playerId,
      imageData: submission.drawingData,
      prompt: submission.prompt
    }));

    this.io.to(roomCode).emit('phaseChanged', {
      phase: 'guessing',
      timeLeft: gameState.timeLeft,
      drawings: drawings
    });

    // Guessing timer disabled for testing
    // this.startPhaseTimer(roomCode, gameState.timeLeft, () => {
    //   this.endGuessingPhase(roomCode);
    // });
  }

  async submitGuess(roomCode, playerId, playerName, guess) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState || gameState.phase !== 'guessing') {
      throw new Error('Not in guessing phase');
    }

    // Store guess
    if (!gameState.guesses.has(playerId)) {
      gameState.guesses.set(playerId, []);
    }
    
    gameState.guesses.get(playerId).push({
      guess: guess.toLowerCase().trim(),
      submittedAt: new Date()
    });

    // Notify about guess submission
    this.io.to(roomCode).emit('guessSubmitted', {
      playerName,
      guessCount: gameState.guesses.get(playerId).length
    });
  }

  async endGuessingPhase(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    // Calculate scores for this round
    const roundResults = await this.calculateRoundScores(roomCode);
    
    gameState.phase = 'results';
    gameState.roundHistory.push(roundResults);

    // Update total scores
    roundResults.playerResults.forEach(result => {
      const currentScore = gameState.scores.get(result.playerId) || 0;
      gameState.scores.set(result.playerId, currentScore + result.score);
    });

    // Send round results
    this.io.to(roomCode).emit('roundResults', roundResults);
    
    this.io.to(roomCode).emit('gameStats', {
      currentRound: gameState.currentRound,
      totalRounds: gameState.totalRounds,
      scores: Object.fromEntries(
        Array.from(gameState.scores.entries()).map(([playerId, score]) => {
          const room = this.roomManager.getRoom(roomCode);
          const player = room.players.find(p => p.id === playerId);
          return [player ? player.name : playerId, score];
        })
      )
    });

    // Wait a bit then move to next round
    setTimeout(() => {
      this.nextRound(roomCode);
    }, 5000);
  }

  async calculateRoundScores(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    const room = this.roomManager.getRoom(roomCode);
    
    const playerResults = [];
    const prompt = gameState.currentPrompt;

    for (const [playerId, submission] of gameState.submissions) {
      const player = room.players.find(p => p.id === playerId);
      if (!player) continue;

      // Calculate AI similarity score with enhanced analysis
      const aiScore = await this.calculateAIScore(submission.drawingData, prompt, player.name);
      
      // Calculate speed bonus
      const submissionTime = submission.submittedAt - gameState.startTime;
      const maxTime = room.settings.roundTime * 1000;
      const speedBonus = Math.max(0, Math.round((1 - submissionTime / maxTime) * 20));

      // Calculate guess accuracy bonus
      const guesses = gameState.guesses.get(playerId) || [];
      const correctGuesses = guesses.filter(g => 
        g.guess.includes(prompt.toLowerCase()) || 
        prompt.toLowerCase().includes(g.guess)
      ).length;
      const guessBonus = correctGuesses * 10;

      // Total score for this round
      const totalScore = aiScore + speedBonus + guessBonus;

      playerResults.push({
        playerId,
        playerName: player.name,
        drawing: submission.drawingData,
        aiScore,
        speedBonus,
        guessBonus,
        score: totalScore
      });
    }

    return {
      round: gameState.currentRound,
      prompt,
      playerResults: playerResults.sort((a, b) => b.score - a.score)
    };
  }

  async calculateAIScore(drawingData, prompt, playerName = '') {
    try {
      // Use the enhanced AI service for accurate scoring
      const aiService = require('./aiService');
      const evaluation = await aiService.evaluateDrawing(drawingData, prompt);
      
      if (evaluation && typeof evaluation.similarity === 'number') {
        return evaluation.similarity;
      }
      
      // Fallback to enhanced mock evaluation with drawing data analysis
      const mockEval = aiService.mockEvaluation(prompt, playerName, drawingData);
      return mockEval.similarity;
      
    } catch (error) {
      console.error('AI scoring error:', error);
      
      // Final fallback - much more conservative scoring
      const baseScore = Math.floor(Math.random() * 30) + 20; // 20-50 range
      return Math.max(15, Math.min(60, baseScore));
    }
  }

  async nextRound(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    gameState.currentRound++;

    if (gameState.currentRound > gameState.totalRounds) {
      // Game finished
      await this.endGame(roomCode);
    } else {
      // Start next round
      gameState.currentPrompt = this.getRandomPrompt();
      gameState.startTime = new Date();
      await this.startDrawingPhase(roomCode);
    }
  }

  async endGame(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    // Calculate final standings (room might already be gone after disconnects)
    const finalScores = Object.fromEntries(
      Array.from(gameState.scores.entries()).map(([playerId, score]) => {
        const room = this.roomManager.getRoom(roomCode);
        const name = room?.players?.find(p => p.id === playerId)?.name ?? playerId;
        return [name, score];
      })
    );

    const winner = Object.entries(finalScores).reduce((a, b) => 
      finalScores[a[0]] > finalScores[b[0]] ? a : b
    )[0];

    // Calculate game statistics
    const gameStats = this.calculateGameStats(gameState);

    this.io.to(roomCode).emit('gameEnded', {
      finalScores,
      winner,
      totalRounds: gameState.totalRounds,
      roundHistory: gameState.roundHistory,
      gameStats
    });

    // Clean up
    this.activeGames.delete(roomCode);
    this.clearPhaseTimer(roomCode);
    this.roomManager.updateGameState(roomCode, 'finished');
  }

  calculateGameStats(gameState) {
    // Calculate various game statistics
    const stats = {
      bestRound: null,
      mostCreative: null,
      fastestPlayer: null,
      aiFavorite: null
    };

    // Find best round (highest average score)
    let bestRoundScore = 0;
    gameState.roundHistory.forEach((round, index) => {
      const avgScore = round.playerResults.reduce((sum, p) => sum + p.score, 0) / round.playerResults.length;
      if (avgScore > bestRoundScore) {
        bestRoundScore = avgScore;
        stats.bestRound = { round: index + 1, averageScore: Math.round(avgScore) };
      }
    });

    // Additional stats would be calculated here...

    return stats;
  }

  startPhaseTimer(roomCode, duration, callback) {
    this.clearPhaseTimer(roomCode);
    
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    let timeLeft = duration;
    
    const timer = setInterval(() => {
      timeLeft--;
      gameState.timeLeft = timeLeft;
      
      // Emit time updates every 5 seconds or in last 10 seconds
      if (timeLeft % 5 === 0 || timeLeft <= 10) {
        this.io.to(roomCode).emit('timeUpdate', { timeLeft });
      }
      
      if (timeLeft <= 0) {
        clearInterval(timer);
        this.gameTimers.delete(roomCode);
        callback();
      }
    }, 1000);
    
    this.gameTimers.set(roomCode, timer);
  }

  clearPhaseTimer(roomCode) {
    const timer = this.gameTimers.get(roomCode);
    if (timer) {
      clearInterval(timer);
      this.gameTimers.delete(roomCode);
    }
  }

  getRandomPrompt() {
    return this.prompts[Math.floor(Math.random() * this.prompts.length)];
  }

  getActiveGameCount() {
    return this.activeGames.size;
  }

  getGameState(roomCode) {
    return this.activeGames.get(roomCode);
  }

  // Force end game (for cleanup)
  forceEndGame(roomCode) {
    this.clearPhaseTimer(roomCode);
    this.activeGames.delete(roomCode);
  }
}

module.exports = GameManager;
