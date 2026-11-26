const express = require("express");
const router = express.Router();

const callPermissionController = require("./callPermission.controller");
const { isAuthorized } = require("../../middleware/auth/passport.auth");
const blockedUser = require("../../middleware/blockedUser");
const accessControl = require("../../middleware/accessLevelsAPI");

// Send a call permission request
router.post(
    "/request",
    isAuthorized,
    blockedUser,
    accessControl.guest,
    callPermissionController.sendRequest
);

// Accept a call permission request
router.post(
    "/accept",
    isAuthorized,
    blockedUser,
    accessControl.guest,
    callPermissionController.acceptRequest
);

// Reject a call permission request
router.post(
    "/reject",
    isAuthorized,
    blockedUser,
    accessControl.guest,
    callPermissionController.rejectRequest
);

// Revoke call permission
router.delete(
    "/:userId",
    isAuthorized,
    blockedUser,
    accessControl.guest,
    callPermissionController.revokePermission
);

// Get pending requests (sent and received)
router.get(
    "/pending",
    isAuthorized,
    blockedUser,
    accessControl.guest,
    callPermissionController.getPendingRequests
);

// Get connected users (users I can call)
router.get(
    "/connected",
    isAuthorized,
    blockedUser,
    accessControl.guest,
    callPermissionController.getConnectedUsers
);

// Get permission status with a specific user
router.get(
    "/status/:userId",
    isAuthorized,
    blockedUser,
    accessControl.guest,
    callPermissionController.getPermissionStatus
);

module.exports = router;
