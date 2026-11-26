const BannedIPModel = require("../models/BannedIP.model");

module.exports = class BannedIP {
  constructor() {}

  // Check if IP is banned
  async isIPBanned(ip) {
    const result = await BannedIPModel.exists({ ip: ip });
    return result;
  }

  // Ban an IP
  async banIP(ip, reason, bannedBy) {
    const result = await BannedIPModel.create({
      ip: ip,
      reason: reason,
      bannedBy: bannedBy,
    });
    return result;
  }

  // Unban an IP
  async unbanIP(ip) {
    const result = await BannedIPModel.findOneAndDelete({ ip: ip });
    return result;
  }

  // Get all banned IPs with pagination
  async getAllBannedIPs(limit, skip) {
    const result = await BannedIPModel.find()
      .populate("bannedBy", { _id: 1, username: 1 })
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 });
    return result;
  }

  // Count all banned IPs
  async countBannedIPs() {
    const count = await BannedIPModel.countDocuments();
    return count;
  }

  // Find banned IP by IP address
  async findBannedIP(ip) {
    const result = await BannedIPModel.findOne({ ip: ip }).populate("bannedBy", {
      _id: 1,
      username: 1,
    });
    return result;
  }
};
