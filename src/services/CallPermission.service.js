const CallPermissionModel = require("../models/CallPermission.model");

module.exports = class CallPermission {
    constructor() {}

    /**
     * Send a call permission request
     * @param {string} requesterId - ID of user sending request
     * @param {string} targetId - ID of user receiving request
     * @returns {Promise<object>} - Created permission request
     */
    async sendRequest(requesterId, targetId) {
        // Check if a permission already exists (in either direction)
        const existingPermission = await this.findPermissionBetweenUsers(requesterId, targetId);

        if (existingPermission) {
            if (existingPermission.status === 'accepted') {
                throw new Error('Permission already granted');
            }
            if (existingPermission.status === 'pending') {
                throw new Error('Request already pending');
            }
            // If rejected, allow re-requesting by updating the existing record
            if (existingPermission.status === 'rejected') {
                return CallPermissionModel.findByIdAndUpdate(
                    existingPermission._id,
                    {
                        status: 'pending',
                        requester: requesterId,
                        target: targetId,
                        rejectedAt: null
                    },
                    { new: true }
                );
            }
        }

        return CallPermissionModel.create({
            requester: requesterId,
            target: targetId,
            status: 'pending'
        });
    }

    /**
     * Accept a call permission request
     * @param {string} permissionId - ID of the permission request
     * @param {string} targetId - ID of user accepting (must be the target)
     * @returns {Promise<object>} - Updated permission
     */
    async acceptRequest(permissionId, targetId) {
        const permission = await CallPermissionModel.findById(permissionId);

        if (!permission) {
            throw new Error('Permission request not found');
        }

        if (permission.target.toString() !== targetId.toString()) {
            throw new Error('Not authorized to accept this request');
        }

        if (permission.status !== 'pending') {
            throw new Error('Request is not pending');
        }

        return CallPermissionModel.findByIdAndUpdate(
            permissionId,
            {
                status: 'accepted',
                acceptedAt: new Date()
            },
            { new: true }
        ).populate('requester', '_id username icon')
         .populate('target', '_id username icon');
    }

    /**
     * Reject a call permission request
     * @param {string} permissionId - ID of the permission request
     * @param {string} targetId - ID of user rejecting (must be the target)
     * @returns {Promise<object>} - Updated permission
     */
    async rejectRequest(permissionId, targetId) {
        const permission = await CallPermissionModel.findById(permissionId);

        if (!permission) {
            throw new Error('Permission request not found');
        }

        if (permission.target.toString() !== targetId.toString()) {
            throw new Error('Not authorized to reject this request');
        }

        if (permission.status !== 'pending') {
            throw new Error('Request is not pending');
        }

        return CallPermissionModel.findByIdAndUpdate(
            permissionId,
            {
                status: 'rejected',
                rejectedAt: new Date()
            },
            { new: true }
        );
    }

    /**
     * Revoke call permission (either user can revoke)
     * @param {string} userId - ID of user revoking
     * @param {string} otherUserId - ID of the other user in the permission
     * @returns {Promise<object>} - Deleted permission
     */
    async revokePermission(userId, otherUserId) {
        const permission = await this.findAcceptedPermissionBetweenUsers(userId, otherUserId);

        if (!permission) {
            throw new Error('No active permission found');
        }

        return CallPermissionModel.findByIdAndDelete(permission._id);
    }

    /**
     * Check if two users have call permission (mutual permission)
     * @param {string} userId1 - First user ID
     * @param {string} userId2 - Second user ID
     * @returns {Promise<boolean>} - True if permission exists
     */
    async checkPermission(userId1, userId2) {
        const permission = await this.findAcceptedPermissionBetweenUsers(userId1, userId2);
        return !!permission;
    }

    /**
     * Find permission record between two users (any direction, any status)
     * @param {string} userId1 - First user ID
     * @param {string} userId2 - Second user ID
     * @returns {Promise<object|null>} - Permission if found
     */
    async findPermissionBetweenUsers(userId1, userId2) {
        return CallPermissionModel.findOne({
            $or: [
                { requester: userId1, target: userId2 },
                { requester: userId2, target: userId1 }
            ]
        });
    }

    /**
     * Find accepted permission between two users
     * @param {string} userId1 - First user ID
     * @param {string} userId2 - Second user ID
     * @returns {Promise<object|null>} - Permission if found
     */
    async findAcceptedPermissionBetweenUsers(userId1, userId2) {
        return CallPermissionModel.findOne({
            status: 'accepted',
            $or: [
                { requester: userId1, target: userId2 },
                { requester: userId2, target: userId1 }
            ]
        });
    }

    /**
     * Get all pending requests received by a user
     * @param {string} userId - User ID
     * @returns {Promise<array>} - Pending requests
     */
    async getPendingRequestsReceived(userId) {
        return CallPermissionModel.find({
            target: userId,
            status: 'pending'
        }).populate('requester', '_id username icon online')
          .sort({ createdAt: -1 });
    }

    /**
     * Get all pending requests sent by a user
     * @param {string} userId - User ID
     * @returns {Promise<array>} - Pending requests
     */
    async getPendingRequestsSent(userId) {
        return CallPermissionModel.find({
            requester: userId,
            status: 'pending'
        }).populate('target', '_id username icon online')
          .sort({ createdAt: -1 });
    }

    /**
     * Get all users that the given user can call (accepted permissions)
     * @param {string} userId - User ID
     * @param {number} limit - Max results
     * @param {number} skip - Offset
     * @returns {Promise<array>} - Connected users
     */
    async getConnectedUsers(userId, limit = 50, skip = 0) {
        const permissions = await CallPermissionModel.find({
            status: 'accepted',
            $or: [
                { requester: userId },
                { target: userId }
            ]
        })
        .populate('requester', '_id username icon online')
        .populate('target', '_id username icon online')
        .sort({ acceptedAt: -1 })
        .limit(limit)
        .skip(skip);

        // Extract the "other" user from each permission
        return permissions.map(p => {
            const otherUser = p.requester._id.toString() === userId.toString()
                ? p.target
                : p.requester;
            return {
                user: otherUser,
                permissionId: p._id,
                connectedAt: p.acceptedAt
            };
        });
    }

    /**
     * Count connected users for a given user
     * @param {string} userId - User ID
     * @returns {Promise<number>} - Count
     */
    async countConnectedUsers(userId) {
        return CallPermissionModel.countDocuments({
            status: 'accepted',
            $or: [
                { requester: userId },
                { target: userId }
            ]
        });
    }

    /**
     * Delete all permissions for a user (when user is deleted)
     * @param {string} userId - User ID
     * @returns {Promise<object>} - Delete result
     */
    async deleteAllPermissionsForUser(userId) {
        return CallPermissionModel.deleteMany({
            $or: [
                { requester: userId },
                { target: userId }
            ]
        });
    }

    /**
     * Find permission by ID
     * @param {string} permissionId - Permission ID
     * @returns {Promise<object|null>} - Permission
     */
    async findById(permissionId) {
        return CallPermissionModel.findById(permissionId)
            .populate('requester', '_id username icon')
            .populate('target', '_id username icon');
    }
};
