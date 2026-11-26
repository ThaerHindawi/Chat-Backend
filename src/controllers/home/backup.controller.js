const BackupService = require("../../services/Backup.service");
const path = require("path");
const fs = require("fs");

const backupService = new BackupService();

exports.createBackup = async (req, res) => {
  try {
    console.log("Starting backup creation...");
    const result = await backupService.createBackup();

    return res.send({
      success: true,
      message: "Backup created successfully",
      backup: {
        fileName: result.fileName,
        size: result.size,
        sizeFormatted: formatBytes(result.size),
      },
    });
  } catch (err) {
    console.error("Backup creation failed:", err);
    return res.status(500).send({
      error: "Failed to create backup",
      details: err.message,
    });
  }
};

exports.downloadBackup = async (req, res) => {
  try {
    const { fileName } = req.params;

    if (!fileName || !fileName.endsWith(".zip")) {
      return res.status(400).send({ error: "Invalid backup file name" });
    }

    const filePath = backupService.getBackupFilePath(fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).send({ error: "Backup file not found" });
    }

    res.download(filePath, fileName);
  } catch (err) {
    console.error("Backup download failed:", err);
    return res.status(500).send({
      error: "Failed to download backup",
      details: err.message,
    });
  }
};

exports.listBackups = async (req, res) => {
  try {
    const backups = await backupService.getBackupsList();

    return res.send({
      total: backups.length,
      backups: backups.map((b) => ({
        ...b,
        sizeFormatted: formatBytes(b.size),
      })),
    });
  } catch (err) {
    console.error("Failed to list backups:", err);
    return res.status(500).send({
      error: "Failed to list backups",
      details: err.message,
    });
  }
};

exports.deleteBackup = async (req, res) => {
  try {
    const { fileName } = req.params;

    if (!fileName || !fileName.endsWith(".zip")) {
      return res.status(400).send({ error: "Invalid backup file name" });
    }

    await backupService.deleteBackup(fileName);

    return res.send({
      success: true,
      message: "Backup deleted successfully",
    });
  } catch (err) {
    console.error("Failed to delete backup:", err);
    return res.status(500).send({
      error: "Failed to delete backup",
      details: err.message,
    });
  }
};

// Restore from an existing backup file on server
exports.restoreBackup = async (req, res) => {
  try {
    const { fileName } = req.params;

    if (!fileName || !fileName.endsWith(".zip")) {
      return res.status(400).send({ error: "Invalid backup file name" });
    }

    const filePath = backupService.getBackupFilePath(fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).send({ error: "Backup file not found" });
    }

    console.log(`Starting restore from: ${fileName}`);
    const results = await backupService.restoreFromBackup(filePath);

    return res.send({
      success: true,
      message: "Backup restored successfully",
      results,
    });
  } catch (err) {
    console.error("Restore failed:", err);
    return res.status(500).send({
      error: "Failed to restore backup",
      details: err.message,
    });
  }
};

// Restore from uploaded backup file
exports.uploadAndRestore = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).send({ error: "No backup file uploaded" });
    }

    const uploadedFilePath = req.file.path;

    if (!req.file.originalname.endsWith(".zip")) {
      // Clean up invalid file
      fs.unlinkSync(uploadedFilePath);
      return res.status(400).send({ error: "Invalid file format. Please upload a .zip backup file" });
    }

    console.log(`Starting restore from uploaded file: ${req.file.originalname}`);
    const results = await backupService.restoreFromUploadedFile(uploadedFilePath);

    return res.send({
      success: true,
      message: "Backup uploaded and restored successfully",
      results,
    });
  } catch (err) {
    console.error("Upload and restore failed:", err);
    return res.status(500).send({
      error: "Failed to restore from uploaded backup",
      details: err.message,
    });
  }
};

function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}
