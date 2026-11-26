const express = require("express");
const router = express.Router();
const backupController = require("./backup.controller");
const accessControl = require("../../middleware/accessLevelsAPI");
const { isAuthorized } = require("../../middleware/auth/passport.auth");
const upload = require("../../middleware/fileUploads");

// Create a new backup (database + uploads)
router.post("/", isAuthorized, accessControl.superAdmin, backupController.createBackup);

// List all backups
router.get("/", isAuthorized, accessControl.superAdmin, backupController.listBackups);

// Download a specific backup
router.get("/download/:fileName", isAuthorized, accessControl.superAdmin, backupController.downloadBackup);

// Restore from existing backup on server
router.post("/restore/:fileName", isAuthorized, accessControl.superAdmin, backupController.restoreBackup);

// Upload and restore from backup file
router.post("/upload-restore", isAuthorized, accessControl.superAdmin, upload("backups").single("backup"), backupController.uploadAndRestore);

// Delete a backup
router.delete("/:fileName", isAuthorized, accessControl.superAdmin, backupController.deleteBackup);

module.exports = router;
