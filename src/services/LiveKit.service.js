const { AccessToken, RoomServiceClient } = require("livekit-server-sdk");

class LiveKitService {
  constructor() {
    this.apiKey = process.env.LIVEKIT_API_KEY;
    this.apiSecret = process.env.LIVEKIT_API_SECRET;
    // HTTP(S) URL for server-side API calls (RoomService)
    this.apiHost = process.env.LIVEKIT_API_URL || process.env.LIVEKIT_HOST;
    // WebSocket URL for frontend client connections
    this.wsHost = process.env.LIVEKIT_WS_URL || process.env.LIVEKIT_HOST;

    if (this.apiHost) {
      this.roomService = new RoomServiceClient(this.apiHost, this.apiKey, this.apiSecret);
    }
  }

  /**
   * Get the WebSocket URL for frontend clients
   * @returns {string}
   */
  getWebSocketUrl() {
    return this.wsHost;
  }

  /**
   * Generate a deterministic room name for 1-to-1 calls
   * Sorts user IDs to ensure same room regardless of who initiates
   * @param {string} userId1 
   * @param {string} userId2 
   * @returns {string} Room name
   */
  generateRoomName(userId1, userId2) {
    const sortedIds = [userId1.toString(), userId2.toString()].sort();
    return `call_${sortedIds[0]}_${sortedIds[1]}`;
  }

  /**
   * Generate an access token for a participant
   * @param {string} roomName - The room to join
   * @param {string} participantId - User's ID
   * @param {string} participantName - User's display name
   * @param {object} options - Additional options
   * @returns {Promise<string>} JWT access token
   */
  async generateToken(roomName, participantId, participantName, options = {}) {
    if (!this.apiKey || !this.apiSecret) {
      throw new Error("LiveKit API credentials not configured");
    }

    const at = new AccessToken(this.apiKey, this.apiSecret, {
      identity: participantId.toString(),
      name: participantName,
      // Token expires in 1 hour (can be refreshed)
      ttl: options.ttl || "1h",
    });

    // Grant permissions for the room
    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return await at.toJwt();
  }

  /**
   * Create a room explicitly (optional - rooms auto-create on join)
   * @param {string} roomName 
   * @param {object} options 
   * @returns {Promise<object>} Room info
   */
  async createRoom(roomName, options = {}) {
    if (!this.roomService) {
      throw new Error("LiveKit room service not configured");
    }

    return await this.roomService.createRoom({
      name: roomName,
      emptyTimeout: options.emptyTimeout || 300, // 5 minutes
      maxParticipants: options.maxParticipants || 2, // 1-to-1 calls
    });
  }

  /**
   * List participants in a room
   * @param {string} roomName 
   * @returns {Promise<Array>} Participants
   */
  async listParticipants(roomName) {
    if (!this.roomService) {
      throw new Error("LiveKit room service not configured");
    }

    return await this.roomService.listParticipants(roomName);
  }

  /**
   * Remove a participant from a room (end their call)
   * @param {string} roomName 
   * @param {string} participantId 
   * @returns {Promise<void>}
   */
  async removeParticipant(roomName, participantId) {
    if (!this.roomService) {
      throw new Error("LiveKit room service not configured");
    }

    return await this.roomService.removeParticipant(roomName, participantId.toString());
  }

  /**
   * Delete a room (ends call for everyone)
   * @param {string} roomName 
   * @returns {Promise<void>}
   */
  async deleteRoom(roomName) {
    if (!this.roomService) {
      throw new Error("LiveKit room service not configured");
    }

    return await this.roomService.deleteRoom(roomName);
  }

  /**
   * Get active rooms
   * @returns {Promise<Array>} List of rooms
   */
  async listRooms() {
    if (!this.roomService) {
      throw new Error("LiveKit room service not configured");
    }

    return await this.roomService.listRooms();
  }
}

module.exports = LiveKitService;

