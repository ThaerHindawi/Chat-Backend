const express = require("express");
const router = express.Router();

const callController = require("./call.controller");
const { isAuthorized } = require("../../middleware/auth/passport.auth");
const blockedUser = require("../../middleware/blockedUser");
const accessControl = require("../../middleware/accessLevelsAPI");

// Initiate a video call
router.post(
  "/initiate",
  isAuthorized,
  blockedUser,
  accessControl.guest,
  callController.initiateCall
);

// Accept an incoming call
router.post(
  "/accept",
  isAuthorized,
  blockedUser,
  accessControl.guest,
  callController.acceptCall
);

// Reject an incoming call
router.post(
  "/reject",
  isAuthorized,
  blockedUser,
  accessControl.guest,
  callController.rejectCall
);

// End an ongoing call
router.post(
  "/end",
  isAuthorized,
  blockedUser,
  accessControl.guest,
  callController.endCall
);

// Refresh token (for reconnection)
router.post(
  "/token",
  isAuthorized,
  blockedUser,
  accessControl.guest,
  callController.refreshToken
);

// Check if user can be called
router.get(
  "/status/:participantId",
  isAuthorized,
  blockedUser,
  accessControl.guest,
  callController.getCallStatus
);

module.exports = router;

