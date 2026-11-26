const CallPermissionService = require("../../services/CallPermission.service");
const UserService = require("../../services/User.service");
const { getIO } = require("../../utils/sockets.utils");

const callPermissions = new CallPermissionService();
const users = new UserService();

/**
 * Send a call permission request
 * POST /api/v1/call-permissions/request
 * Body: { targetId }
 */
exports.sendRequest = async (req, res) => {
    try {
        const requester = req.user;
        const { targetId } = req.body;

        if (!targetId) {
            return res.status(400).send({ error: "targetId is required" });
        }

        if (targetId === requester._id.toString()) {
            return res.status(400).send({ error: "Cannot send request to yourself" });
        }

        // Check if target exists
        const target = await users.findUserById(targetId);
        if (!target) {
            return res.status(404).send({ error: "User not found" });
        }

        // Check if either user has blocked the other
        if (
            requester.blockedUsers?.includes(targetId) ||
            requester.usersBlockedMe?.includes(targetId)
        ) {
            return res.status(403).send({ error: "Cannot send request to this user" });
        }

        const permission = await callPermissions.sendRequest(
            requester._id,
            targetId
        );

        // Notify target via socket
        const io = getIO();
        io.to(targetId).emit("callPermissionRequest", {
            permissionId: permission._id,
            requester: {
                id: requester._id,
                username: requester.username,
                icon: requester.icon
            }
        });

        return res.status(201).send({
            message: "Request sent successfully",
            permission: {
                id: permission._id,
                status: permission.status,
                target: {
                    id: target._id,
                    username: target.username,
                    icon: target.icon
                }
            }
        });
    } catch (err) {
        console.error("Error sending call permission request:", err);
        if (err.message.includes('already')) {
            return res.status(409).send({ error: err.message });
        }
        return res.status(500).send({ error: "Could not send request" });
    }
};

/**
 * Accept a call permission request
 * POST /api/v1/call-permissions/accept
 * Body: { permissionId }
 */
exports.acceptRequest = async (req, res) => {
    try {
        const user = req.user;
        const { permissionId } = req.body;

        if (!permissionId) {
            return res.status(400).send({ error: "permissionId is required" });
        }

        const permission = await callPermissions.acceptRequest(
            permissionId,
            user._id
        );

        // Notify requester via socket
        const io = getIO();
        io.to(permission.requester._id.toString()).emit("callPermissionAccepted", {
            permissionId: permission._id,
            acceptedBy: {
                id: user._id,
                username: user.username,
                icon: user.icon
            }
        });

        return res.send({
            message: "Request accepted",
            permission: {
                id: permission._id,
                status: permission.status,
                requester: permission.requester,
                target: permission.target,
                acceptedAt: permission.acceptedAt
            }
        });
    } catch (err) {
        console.error("Error accepting call permission:", err);
        if (err.message.includes('Not authorized')) {
            return res.status(403).send({ error: err.message });
        }
        if (err.message.includes('not found') || err.message.includes('not pending')) {
            return res.status(400).send({ error: err.message });
        }
        return res.status(500).send({ error: "Could not accept request" });
    }
};

/**
 * Reject a call permission request
 * POST /api/v1/call-permissions/reject
 * Body: { permissionId }
 */
exports.rejectRequest = async (req, res) => {
    try {
        const user = req.user;
        const { permissionId } = req.body;

        if (!permissionId) {
            return res.status(400).send({ error: "permissionId is required" });
        }

        const permission = await callPermissions.rejectRequest(
            permissionId,
            user._id
        );

        // Notify requester via socket
        const io = getIO();
        io.to(permission.requester.toString()).emit("callPermissionRejected", {
            permissionId: permission._id,
            rejectedBy: {
                id: user._id,
                username: user.username
            }
        });

        return res.send({
            message: "Request rejected",
            success: true
        });
    } catch (err) {
        console.error("Error rejecting call permission:", err);
        if (err.message.includes('Not authorized')) {
            return res.status(403).send({ error: err.message });
        }
        return res.status(500).send({ error: "Could not reject request" });
    }
};

/**
 * Revoke call permission
 * DELETE /api/v1/call-permissions/:userId
 */
exports.revokePermission = async (req, res) => {
    try {
        const user = req.user;
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).send({ error: "userId is required" });
        }

        await callPermissions.revokePermission(
            user._id,
            userId
        );

        // Notify the other user via socket
        const io = getIO();
        io.to(userId).emit("callPermissionRevoked", {
            revokedBy: {
                id: user._id,
                username: user.username
            }
        });

        return res.send({
            message: "Permission revoked",
            success: true
        });
    } catch (err) {
        console.error("Error revoking call permission:", err);
        if (err.message.includes('not found')) {
            return res.status(404).send({ error: err.message });
        }
        return res.status(500).send({ error: "Could not revoke permission" });
    }
};

/**
 * Get pending requests (sent and received)
 * GET /api/v1/call-permissions/pending
 */
exports.getPendingRequests = async (req, res) => {
    try {
        const user = req.user;

        const [received, sent] = await Promise.all([
            callPermissions.getPendingRequestsReceived(user._id),
            callPermissions.getPendingRequestsSent(user._id)
        ]);

        return res.send({
            received: received.map(p => ({
                id: p._id,
                requester: p.requester,
                createdAt: p.createdAt
            })),
            sent: sent.map(p => ({
                id: p._id,
                target: p.target,
                createdAt: p.createdAt
            }))
        });
    } catch (err) {
        console.error("Error getting pending requests:", err);
        return res.status(500).send({ error: "Could not get pending requests" });
    }
};

/**
 * Get connected users (users I can call)
 * GET /api/v1/call-permissions/connected
 * Query: { limit, skip }
 */
exports.getConnectedUsers = async (req, res) => {
    try {
        const user = req.user;
        const limit = parseInt(req.query.limit) || 50;
        const skip = parseInt(req.query.skip) || 0;

        const [connectedUsers, total] = await Promise.all([
            callPermissions.getConnectedUsers(user._id, limit, skip),
            callPermissions.countConnectedUsers(user._id)
        ]);

        return res.send({
            users: connectedUsers,
            total,
            limit,
            skip
        });
    } catch (err) {
        console.error("Error getting connected users:", err);
        return res.status(500).send({ error: "Could not get connected users" });
    }
};

/**
 * Check permission status with a specific user
 * GET /api/v1/call-permissions/status/:userId
 */
exports.getPermissionStatus = async (req, res) => {
    try {
        const user = req.user;
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).send({ error: "userId is required" });
        }

        const permission = await callPermissions.findPermissionBetweenUsers(
            user._id,
            userId
        );

        if (!permission) {
            return res.send({
                hasPermission: false,
                status: null,
                canSendRequest: true
            });
        }

        return res.send({
            hasPermission: permission.status === 'accepted',
            status: permission.status,
            permissionId: permission._id,
            canSendRequest: permission.status === 'rejected',
            isRequester: permission.requester.toString() === user._id.toString()
        });
    } catch (err) {
        console.error("Error getting permission status:", err);
        return res.status(500).send({ error: "Could not get permission status" });
    }
};
