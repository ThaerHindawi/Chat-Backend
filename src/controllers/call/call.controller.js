const LiveKitService = require("../../services/LiveKit.service");
const UserService = require("../../services/User.service");
const CallPermissionService = require("../../services/CallPermission.service");
const { getIO } = require("../../utils/sockets.utils");

const liveKit = new LiveKitService();
const users = new UserService();
const callPermissions = new CallPermissionService();

/**
 * Initiate a video call
 * POST /api/v1/calls/initiate
 * Body: { receiverId }
 * Returns: { roomName, token, livekitHost }
 */
exports.initiateCall = async (req, res) => {
  try {
    const caller = req.user;
    const { receiverId } = req.body;

    if (!receiverId) {
      return res.status(400).send({ error: "receiverId is required" });
    }

    if (receiverId === caller._id.toString()) {
      return res.status(400).send({ error: "Cannot call yourself" });
    }

    // Check if receiver exists
    const receiver = await users.findUserById(receiverId);
    if (!receiver) {
      return res.status(404).send({ error: "User not found" });
    }

    // Check if receiver blocked caller or vice versa
    if (
      caller.blockedUsers?.includes(receiverId) ||
      caller.usersBlockedMe?.includes(receiverId)
    ) {
      return res.status(403).send({ error: "Cannot call this user" });
    }

    // Check call permission
    const hasPermission = await callPermissions.checkPermission(
      caller._id,
      receiverId
    );
    if (!hasPermission) {
      return res.status(403).send({
        error: "Call permission required",
        code: "PERMISSION_REQUIRED"
      });
    }

    // Generate room name (deterministic based on both user IDs)
    const roomName = liveKit.generateRoomName(caller._id, receiverId);

    // Generate token for caller
    const token = await liveKit.generateToken(
      roomName,
      caller._id.toString(),
      caller.username
    );

    // Notify receiver via socket
    const io = getIO();
    io.to(receiverId).emit("incomingCall", {
      callerId: caller._id,
      callerName: caller.username,
      callerIcon: caller.icon,
      roomName: roomName,
      callType: "video",
    });

    return res.send({
      roomName,
      token,
      livekitHost: liveKit.getWebSocketUrl(),
      receiver: {
        id: receiver._id,
        username: receiver.username,
        icon: receiver.icon,
      },
    });
  } catch (err) {
    console.error("Error initiating call:", err);
    return res.status(500).send({ error: "Could not initiate call" });
  }
};

/**
 * Accept an incoming call
 * POST /api/v1/calls/accept
 * Body: { callerId }
 * Returns: { roomName, token, livekitHost }
 */
exports.acceptCall = async (req, res) => {
  try {
    const receiver = req.user;
    const { callerId } = req.body;

    if (!callerId) {
      return res.status(400).send({ error: "callerId is required" });
    }

    // Get caller info
    const caller = await users.findUserById(callerId);
    if (!caller) {
      return res.status(404).send({ error: "Caller not found" });
    }

    // Generate room name (same as when call was initiated)
    const roomName = liveKit.generateRoomName(callerId, receiver._id);

    // Generate token for receiver
    const token = await liveKit.generateToken(
      roomName,
      receiver._id.toString(),
      receiver.username
    );

    // Notify caller that call was accepted
    const io = getIO();
    io.to(callerId).emit("callAccepted", {
      odillarId: receiver._id,
      receiverName: receiver.username,
      roomName: roomName,
    });

    return res.send({
      roomName,
      token,
      livekitHost: liveKit.getWebSocketUrl(),
      caller: {
        id: caller._id,
        username: caller.username,
        icon: caller.icon,
      },
    });
  } catch (err) {
    console.error("Error accepting call:", err);
    return res.status(500).send({ error: "Could not accept call" });
  }
};

/**
 * Reject an incoming call
 * POST /api/v1/calls/reject
 * Body: { callerId, reason? }
 */
exports.rejectCall = async (req, res) => {
  try {
    const receiver = req.user;
    const { callerId, reason } = req.body;

    if (!callerId) {
      return res.status(400).send({ error: "callerId is required" });
    }

    // Notify caller that call was rejected
    const io = getIO();
    io.to(callerId).emit("callRejected", {
      odillarId: receiver._id,
      receiverName: receiver.username,
      reason: reason || "declined",
    });

    return res.send({ success: true });
  } catch (err) {
    console.error("Error rejecting call:", err);
    return res.status(500).send({ error: "Could not reject call" });
  }
};

/**
 * End an ongoing call
 * POST /api/v1/calls/end
 * Body: { participantId } - The other participant's ID
 */
exports.endCall = async (req, res) => {
  try {
    const user = req.user;
    const { participantId } = req.body;

    if (!participantId) {
      return res.status(400).send({ error: "participantId is required" });
    }

    const roomName = liveKit.generateRoomName(user._id, participantId);

    // Notify the other participant
    const io = getIO();
    io.to(participantId).emit("callEnded", {
      odillarId: user._id,
      reason: "ended",
    });

    // Optionally delete the room (ends call for everyone)
    try {
      await liveKit.deleteRoom(roomName);
    } catch (e) {
      // Room might already be empty/deleted, ignore
    }

    return res.send({ success: true });
  } catch (err) {
    console.error("Error ending call:", err);
    return res.status(500).send({ error: "Could not end call" });
  }
};

/**
 * Get a new token (for reconnection or token refresh)
 * POST /api/v1/calls/token
 * Body: { participantId } - The other participant's ID
 */
exports.refreshToken = async (req, res) => {
  try {
    const user = req.user;
    const { participantId } = req.body;

    if (!participantId) {
      return res.status(400).send({ error: "participantId is required" });
    }

    const roomName = liveKit.generateRoomName(user._id, participantId);

    const token = await liveKit.generateToken(
      roomName,
      user._id.toString(),
      user.username
    );

    return res.send({
      roomName,
      token,
      livekitHost: liveKit.getWebSocketUrl(),
    });
  } catch (err) {
    console.error("Error refreshing token:", err);
    return res.status(500).send({ error: "Could not refresh token" });
  }
};

/**
 * Check call status / availability
 * GET /api/v1/calls/status/:participantId
 */
exports.getCallStatus = async (req, res) => {
  try {
    const user = req.user;
    const { participantId } = req.params;

    const participant = await users.findUserById(participantId);
    if (!participant) {
      return res.status(404).send({ error: "User not found" });
    }

    // Check if blocked
    const isBlocked =
      user.blockedUsers?.includes(participantId) ||
      user.usersBlockedMe?.includes(participantId);

    // Check call permission
    const hasCallPermission = await callPermissions.checkPermission(
      user._id,
      participantId
    );

    return res.send({
      canCall: !isBlocked && participant.status === 1 && hasCallPermission,
      isOnline: participant.online || false,
      isBlocked,
      hasCallPermission,
    });
  } catch (err) {
    console.error("Error getting call status:", err);
    return res.status(500).send({ error: "Could not get call status" });
  }
};

