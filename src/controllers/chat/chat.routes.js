const express = require('express');
const router = express.Router();

const chatController = require('./chat.controller');
const accessControl = require('../../middleware/accessLevelsAPI');

const blockedUser = require('../../middleware/blockedUser');
const requireVerified = require('../../middleware/requireVerified');
// const fileUpload = require('express-fileupload');

const {
    isAuthorized
} = require('../../middleware/auth/passport.auth');

const upload = require('../../middleware/fileUploads');

// router.use(fileUpload({
//     limits: { fileSize: 50 * 1024 * 1024 },
//     // useTempFiles : true,
//     // tempFileDir : './tmp/'
// }));

// R2 presigned upload for room chat
router.post("/room/upload-file-url", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.getRoomUploadUrl);
// finalize after client uploads to R2
router.post("/room/finalize-upload", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.finalizeRoomUpload);

// get direct chat (private) for specific user chat
router.get("/receiver/:receiverId", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.getDirectPrivateChatMessages);

// get all reports (admin only)
router.get("/reports", isAuthorized, blockedUser, accessControl.admin, chatController.getReports);

// Report user
router.post("/reports", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.createReport);

// Delete Report
router.delete("/reports/:reportId", isAuthorized, blockedUser, accessControl.admin, chatController.deleteReport);

// Report a message (any logged-in user)
router.post("/reports/message", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.reportMessage);

// Get message reports (admin only)
router.get("/reports/messages", isAuthorized, blockedUser, accessControl.admin, chatController.getMessageReports);

// Dismiss a report (admin only)
router.patch("/reports/:reportId/dismiss", isAuthorized, blockedUser, accessControl.admin, chatController.dismissReport);

// Resolve: delete the message + delete the report (admin only)
router.post("/reports/:reportId/resolve", isAuthorized, blockedUser, accessControl.admin, chatController.resolveReport);

// R2 presigned upload for private chat
router.post("/private/upload-file-url", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.getPrivateUploadUrl);
// finalize after client uploads to R2 (private)
router.post("/private/finalize-upload", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.finalizePrivateUpload);

// kick out user
// router.post("/chat/room/kick-out-user", isAuthorized, blockedUser, accessControl.moderator, chatController.kickOutUser);

// remove message from room
router.delete("/room/remove-message", isAuthorized, blockedUser, accessControl.admin, chatController.removeMessage);

// remove message by user themselves from room
router.delete("/room/user/remove-message", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.userRemoveMessage);

// remove private message
router.delete("/private/remove-message", isAuthorized, blockedUser, accessControl.superAdmin, chatController.removePrivateMessage);

// user their own private message
router.delete("/private/user/remove-message", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.userRemovePrivateMessage);

// delete entire conversation with another user
router.delete("/private/conversation/:otherUserId", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.deleteConversation);

// get user chat
router.get("/sender/:senderId/receiver/:receiverId", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.getUserChat);

// get room media (images and videos)
router.get("/room/:roomId/media", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.getRoomMedia);

// get signed download URL for room files
router.post("/room/download-url", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.getRoomDownloadUrl);

// get signed download URL for private files
router.post("/private/download-url", isAuthorized, blockedUser, requireVerified, accessControl.guest, chatController.getPrivateDownloadUrl);

module.exports = router;