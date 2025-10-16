class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.playerRoomMap = new Map(); // Track which room each player is in
  }

  createRoom(roomCode, hostId, hostName) {
    const room = {
      code: roomCode,
      host: hostId,
      players: [{
        id: hostId,
        name: hostName,
        ready: false,
        isHost: true
      }],
      settings: {
        maxPlayers: 6,
        roundTime: 60,
        rounds: 3
      },
      gameState: 'lobby', // lobby, playing, finished
      createdAt: new Date(),
      lastActivity: new Date()
    };

    this.rooms.set(roomCode, room);
    this.playerRoomMap.set(hostId, roomCode);
    
    return room;
  }

  getRoom(roomCode) {
    return this.rooms.get(roomCode);
  }

  addPlayerToRoom(roomCode, playerId, playerName) {
    const room = this.rooms.get(roomCode);
    if (!room) {
      throw new Error('Room not found');
    }

    if (room.players.length >= room.settings.maxPlayers) {
      throw new Error('Room is full');
    }

    if (room.players.some(p => p.name === playerName)) {
      throw new Error('Player name already taken');
    }

    const player = {
      id: playerId,
      name: playerName,
      ready: false,
      isHost: false
    };

    room.players.push(player);
    room.lastActivity = new Date();
    this.playerRoomMap.set(playerId, roomCode);

    return player;
  }

  removePlayerFromRoom(roomCode, playerId) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const playerIndex = room.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return false;

    const wasHost = room.players[playerIndex].isHost;
    room.players.splice(playerIndex, 1);
    room.lastActivity = new Date();
    this.playerRoomMap.delete(playerId);

    // If host left and there are still players, assign new host
    if (wasHost && room.players.length > 0) {
      room.host = room.players[0].id;
      room.players[0].isHost = true;
    }

    return true;
  }

  updateRoomSettings(roomCode, newSettings) {
    const room = this.rooms.get(roomCode);
    if (!room) {
      throw new Error('Room not found');
    }

    // Validate settings
    if (newSettings.maxPlayers && (newSettings.maxPlayers < 2 || newSettings.maxPlayers > 8)) {
      throw new Error('Invalid max players count');
    }

    if (newSettings.roundTime && (newSettings.roundTime < 30 || newSettings.roundTime > 300)) {
      throw new Error('Invalid round time');
    }

    if (newSettings.rounds && (newSettings.rounds < 1 || newSettings.rounds > 10)) {
      throw new Error('Invalid rounds count');
    }

    room.settings = { ...room.settings, ...newSettings };
    room.lastActivity = new Date();

    return room.settings;
  }

  setPlayerReady(roomCode, playerId, ready = true) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const player = room.players.find(p => p.id === playerId);
    if (!player) return false;

    player.ready = ready;
    room.lastActivity = new Date();

    return true;
  }

  updateGameState(roomCode, gameState) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    room.gameState = gameState;
    room.lastActivity = new Date();

    return true;
  }

  deleteRoom(roomCode) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    // Remove all players from player-room mapping
    room.players.forEach(player => {
      this.playerRoomMap.delete(player.id);
    });

    this.rooms.delete(roomCode);
    return true;
  }

  getPlayerRoom(playerId) {
    const roomCode = this.playerRoomMap.get(playerId);
    return roomCode ? this.rooms.get(roomCode) : null;
  }

  getRoomCount() {
    return this.rooms.size;
  }

  getTotalPlayerCount() {
    let total = 0;
    for (const room of this.rooms.values()) {
      total += room.players.length;
    }
    return total;
  }

  getActiveRooms() {
    return Array.from(this.rooms.values()).filter(room => 
      room.gameState === 'playing' || room.gameState === 'lobby'
    );
  }

  // Clean up inactive rooms (called periodically)
  cleanupInactiveRooms(maxInactiveMinutes = 60) {
    const cutoffTime = new Date(Date.now() - maxInactiveMinutes * 60 * 1000);
    const roomsToDelete = [];

    for (const [roomCode, room] of this.rooms.entries()) {
      if (room.lastActivity < cutoffTime || room.players.length === 0) {
        roomsToDelete.push(roomCode);
      }
    }

    roomsToDelete.forEach(roomCode => {
      console.log(`Cleaning up inactive room: ${roomCode}`);
      this.deleteRoom(roomCode);
    });

    return roomsToDelete.length;
  }

  // Get room statistics
  getRoomStats() {
    const stats = {
      totalRooms: this.rooms.size,
      totalPlayers: this.getTotalPlayerCount(),
      roomsByState: {
        lobby: 0,
        playing: 0,
        finished: 0
      },
      averagePlayersPerRoom: 0
    };

    for (const room of this.rooms.values()) {
      stats.roomsByState[room.gameState] = (stats.roomsByState[room.gameState] || 0) + 1;
    }

    if (stats.totalRooms > 0) {
      stats.averagePlayersPerRoom = Math.round((stats.totalPlayers / stats.totalRooms) * 100) / 100;
    }

    return stats;
  }

  // Validate room code format
  static isValidRoomCode(roomCode) {
    return typeof roomCode === 'string' && 
           roomCode.length === 6 && 
           /^[A-Z0-9]+$/.test(roomCode);
  }

  // Get all rooms (for admin purposes)
  getAllRooms() {
    return Array.from(this.rooms.values());
  }

  // Check if player is host of any room
  isPlayerHost(playerId) {
    for (const room of this.rooms.values()) {
      if (room.host === playerId) {
        return room.code;
      }
    }
    return null;
  }

  // Get room by player ID
  getRoomByPlayerId(playerId) {
    const roomCode = this.playerRoomMap.get(playerId);
    return roomCode ? this.getRoom(roomCode) : null;
  }
}

module.exports = RoomManager;
