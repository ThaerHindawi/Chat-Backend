const AppVersionModel = require("../models/AppVersion.model");

module.exports = class AppVersion {
  constructor() {}

  // Get current app version settings (get the active one)
  async getAppVersion() {
    const result = await AppVersionModel.findOne({ isActive: true }).sort({ createdAt: -1 });
    
    // If no version exists, create a default one
    if (!result) {
      const defaultVersion = await AppVersionModel.create({
        minimumVersion: "1.0.0",
        currentVersion: "1.0.0",
        forceUpdate: false,
        updateMessage: "Please update to the latest version for better experience.",
        downloadUrl: "https://play.google.com/store/apps/details?id=your.app.package",
        isActive: true
      });
      return defaultVersion;
    }
    
    return result;
  }

  // Create new app version settings
  async createAppVersion(versionData) {
    // Deactivate all previous versions
    await AppVersionModel.updateMany({}, { isActive: false });
    
    // Create new active version
    const result = await AppVersionModel.create({
      ...versionData,
      isActive: true
    });
    return result;
  }

  // Update existing app version settings
  async updateAppVersion(versionData) {
    // Find the current active version
    const currentVersion = await AppVersionModel.findOne({ isActive: true });
    
    if (currentVersion) {
      // Update the existing active version
      const result = await AppVersionModel.findByIdAndUpdate(
        currentVersion._id,
        {
          $set: {
            minimumVersion: versionData.minimumVersion || currentVersion.minimumVersion,
            currentVersion: versionData.currentVersion || currentVersion.currentVersion,
            forceUpdate: versionData.forceUpdate !== undefined ? versionData.forceUpdate : currentVersion.forceUpdate,
            updateMessage: versionData.updateMessage || currentVersion.updateMessage,
            downloadUrl: versionData.downloadUrl || currentVersion.downloadUrl
          }
        },
        { new: true }
      );
      return result;
    } else {
      // Create new version if none exists
      return await this.createAppVersion(versionData);
    }
  }

  // Get all app version history
  async getAllAppVersions() {
    const result = await AppVersionModel.find({}).sort({ createdAt: -1 });
    return result;
  }

  // Delete app version by ID
  async deleteAppVersion(id) {
    const result = await AppVersionModel.deleteOne({ _id: id });
    return result;
  }
}; 