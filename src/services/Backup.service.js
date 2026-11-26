const archiver = require("archiver");
const unzipper = require("unzipper");
const fs = require("fs");
const fsPromises = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");

// Import all models
const UserModel = require("../models/User.model");
const RoomModel = require("../models/Room.model");
const ChatRoomModel = require("../models/ChatRoom.model");
const DirectChatModel = require("../models/DirectChat.model");
const ArticleModel = require("../models/Article.model");
const PartnerModel = require("../models/Partner.model");
const FAQModel = require("../models/FAQ.model");
const ContactUsModel = require("../models/ContactUs.model");
const WebsiteSettingsModel = require("../models/WebsiteSettings.model");
const WebsiteInfoModel = require("../models/WebsiteInfo.model");
const PageSEOModel = require("../models/PageSEO.model");
const MaxFileSizeModel = require("../models/MaxFileSize.model");
const OTPModel = require("../models/OTP.model");
const OTPEmailInfoModel = require("../models/OTPEmailInfo.model");
const TokenModel = require("../models/Token.model");
const ReportModel = require("../models/Report.model");
const AppVersionModel = require("../models/AppVersion.model");
const BanIPModel = require("../models/banIP");

const MODELS = {
  users: UserModel,
  rooms: RoomModel,
  chatrooms: ChatRoomModel,
  directchats: DirectChatModel,
  articles: ArticleModel,
  partners: PartnerModel,
  faqs: FAQModel,
  contactus: ContactUsModel,
  websitesettings: WebsiteSettingsModel,
  websiteinfo: WebsiteInfoModel,
  pageseo: PageSEOModel,
  maxfilesize: MaxFileSizeModel,
  otps: OTPModel,
  otpemailinfo: OTPEmailInfoModel,
  tokens: TokenModel,
  reports: ReportModel,
  appversion: AppVersionModel,
  banips: BanIPModel,
};

module.exports = class BackupService {
  constructor() {
    this.backupDir = path.join(__dirname, "../../backups");
    this.uploadsDir = path.join(__dirname, "../../uploads");
  }

  async ensureBackupDir() {
    try {
      await fsPromises.access(this.backupDir);
    } catch {
      await fsPromises.mkdir(this.backupDir, { recursive: true });
    }
  }

  async exportDatabase() {
    const dbExport = {};

    for (const [name, model] of Object.entries(MODELS)) {
      try {
        const documents = await model.find({}).lean();
        dbExport[name] = documents;
        console.log(`Exported ${documents.length} documents from ${name}`);
      } catch (err) {
        console.error(`Error exporting ${name}:`, err.message);
        dbExport[name] = [];
      }
    }

    return dbExport;
  }

  async createBackup() {
    await this.ensureBackupDir();

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupFileName = `backup-${timestamp}.zip`;
    const backupFilePath = path.join(this.backupDir, backupFileName);

    // Export database
    console.log("Exporting database...");
    const dbExport = await this.exportDatabase();

    // Create zip archive
    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(backupFilePath);
      const archive = archiver("zip", {
        zlib: { level: 9 }, // Maximum compression
      });

      output.on("close", () => {
        console.log(`Backup created: ${backupFilePath} (${archive.pointer()} bytes)`);
        resolve({
          fileName: backupFileName,
          filePath: backupFilePath,
          size: archive.pointer(),
        });
      });

      archive.on("error", (err) => {
        reject(err);
      });

      archive.pipe(output);

      // Add database export as JSON file
      archive.append(JSON.stringify(dbExport, null, 2), {
        name: "database/database-export.json",
      });

      // Add individual collection files for easier restore
      for (const [name, data] of Object.entries(dbExport)) {
        archive.append(JSON.stringify(data, null, 2), {
          name: `database/collections/${name}.json`,
        });
      }

      // Add uploads folder if it exists
      if (fs.existsSync(this.uploadsDir)) {
        archive.directory(this.uploadsDir, "uploads");
        console.log("Added uploads folder to backup");
      } else {
        console.log("Uploads folder not found, skipping...");
      }

      archive.finalize();
    });
  }

  async getBackupsList() {
    await this.ensureBackupDir();

    const files = await fsPromises.readdir(this.backupDir);
    const backups = [];

    for (const file of files) {
      if (file.endsWith(".zip")) {
        const filePath = path.join(this.backupDir, file);
        const stats = await fsPromises.stat(filePath);
        backups.push({
          fileName: file,
          size: stats.size,
          createdAt: stats.birthtime,
        });
      }
    }

    // Sort by creation date (newest first)
    backups.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return backups;
  }

  async deleteBackup(fileName) {
    const filePath = path.join(this.backupDir, fileName);

    // Security check - ensure file is in backup directory
    if (!filePath.startsWith(this.backupDir)) {
      throw new Error("Invalid file path");
    }

    if (!fileName.endsWith(".zip")) {
      throw new Error("Invalid backup file");
    }

    await fsPromises.unlink(filePath);
    return { success: true, fileName };
  }

  getBackupFilePath(fileName) {
    const filePath = path.join(this.backupDir, fileName);

    // Security check
    if (!filePath.startsWith(this.backupDir) || !fileName.endsWith(".zip")) {
      throw new Error("Invalid file path");
    }

    return filePath;
  }

  async restoreFromBackup(backupFilePath) {
    const tempDir = path.join(this.backupDir, `temp-restore-${Date.now()}`);
    const results = {
      database: { success: false, collections: {} },
      uploads: { success: false, message: "" },
    };

    try {
      // Create temp directory for extraction
      await fsPromises.mkdir(tempDir, { recursive: true });

      // Extract zip file
      console.log("Extracting backup file...");
      await this.extractZip(backupFilePath, tempDir);

      // Restore database
      console.log("Restoring database...");
      const dbExportPath = path.join(tempDir, "database", "database-export.json");

      if (fs.existsSync(dbExportPath)) {
        const dbData = JSON.parse(await fsPromises.readFile(dbExportPath, "utf-8"));
        results.database = await this.restoreDatabase(dbData);
      } else {
        // Try to restore from individual collection files
        const collectionsDir = path.join(tempDir, "database", "collections");
        if (fs.existsSync(collectionsDir)) {
          const dbData = {};
          const files = await fsPromises.readdir(collectionsDir);
          for (const file of files) {
            if (file.endsWith(".json")) {
              const collectionName = file.replace(".json", "");
              const filePath = path.join(collectionsDir, file);
              dbData[collectionName] = JSON.parse(await fsPromises.readFile(filePath, "utf-8"));
            }
          }
          results.database = await this.restoreDatabase(dbData);
        } else {
          results.database.message = "No database export found in backup";
        }
      }

      // Restore uploads folder
      console.log("Restoring uploads folder...");
      const uploadsBackupPath = path.join(tempDir, "uploads");

      if (fs.existsSync(uploadsBackupPath)) {
        // Remove existing uploads folder
        if (fs.existsSync(this.uploadsDir)) {
          await this.removeDirectory(this.uploadsDir);
        }

        // Copy restored uploads
        await this.copyDirectory(uploadsBackupPath, this.uploadsDir);
        results.uploads.success = true;
        results.uploads.message = "Uploads folder restored successfully";
      } else {
        results.uploads.message = "No uploads folder found in backup";
      }

      return results;
    } finally {
      // Clean up temp directory
      if (fs.existsSync(tempDir)) {
        await this.removeDirectory(tempDir);
      }
    }
  }

  async extractZip(zipPath, destPath) {
    return new Promise((resolve, reject) => {
      fs.createReadStream(zipPath)
        .pipe(unzipper.Extract({ path: destPath }))
        .on("close", resolve)
        .on("error", reject);
    });
  }

  async restoreDatabase(dbData) {
    const results = {
      success: true,
      collections: {},
      errors: [],
    };

    for (const [collectionName, documents] of Object.entries(dbData)) {
      const model = MODELS[collectionName];

      if (!model) {
        console.log(`Skipping unknown collection: ${collectionName}`);
        results.collections[collectionName] = { skipped: true, reason: "Unknown collection" };
        continue;
      }

      try {
        // Delete all existing documents
        await model.deleteMany({});

        // Insert new documents if there are any
        if (documents && documents.length > 0) {
          await model.insertMany(documents, { ordered: false });
          results.collections[collectionName] = { restored: documents.length };
          console.log(`Restored ${documents.length} documents to ${collectionName}`);
        } else {
          results.collections[collectionName] = { restored: 0 };
          console.log(`No documents to restore for ${collectionName}`);
        }
      } catch (err) {
        console.error(`Error restoring ${collectionName}:`, err.message);
        results.collections[collectionName] = { error: err.message };
        results.errors.push({ collection: collectionName, error: err.message });
      }
    }

    results.success = results.errors.length === 0;
    return results;
  }

  async removeDirectory(dirPath) {
    await fsPromises.rm(dirPath, { recursive: true, force: true });
  }

  async copyDirectory(src, dest) {
    await fsPromises.mkdir(dest, { recursive: true });
    const entries = await fsPromises.readdir(src, { withFileTypes: true });

    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);

      if (entry.isDirectory()) {
        await this.copyDirectory(srcPath, destPath);
      } else {
        await fsPromises.copyFile(srcPath, destPath);
      }
    }
  }

  async restoreFromUploadedFile(uploadedFilePath) {
    // Validate file exists
    if (!fs.existsSync(uploadedFilePath)) {
      throw new Error("Uploaded file not found");
    }

    // Perform restore
    const results = await this.restoreFromBackup(uploadedFilePath);

    // Clean up uploaded file after restore
    await fsPromises.unlink(uploadedFilePath);

    return results;
  }
};
