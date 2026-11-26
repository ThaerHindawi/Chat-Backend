const UserIPLogModel = require("../models/UserIPLog.model");

module.exports = class UserIPLog {
  constructor() {}

  // Create a new IP log entry
  createLog(logData) {
    return UserIPLogModel.create(logData);
  }

  // Find logs by user ID with pagination
  findLogsByUserId(userId, limit = 50, skip = 0) {
    return UserIPLogModel.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .populate("user", { username: 1, email: 1, icon: 1 });
  }

  // Find logs by IP address with pagination
  findLogsByIP(ip, limit = 50, skip = 0) {
    return UserIPLogModel.find({ ip: ip })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .populate("user", { username: 1, email: 1, icon: 1 });
  }

  // Find all logs with pagination
  findAllLogs(limit = 50, skip = 0) {
    return UserIPLogModel.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .populate("user", { username: 1, email: 1, icon: 1 });
  }

  // Count logs by user ID
  countLogsByUserId(userId) {
    return UserIPLogModel.countDocuments({ user: userId });
  }

  // Count logs by IP
  countLogsByIP(ip) {
    return UserIPLogModel.countDocuments({ ip: ip });
  }

  // Count all logs
  countAllLogs() {
    return UserIPLogModel.countDocuments();
  }

  // Get unique IPs for a user
  async getUniqueIPsForUser(userId) {
    return UserIPLogModel.distinct("ip", { user: userId });
  }

  // Get unique users for an IP
  async getUniqueUsersForIP(ip) {
    const logs = await UserIPLogModel.find({ ip: ip })
      .distinct("user");
    return logs;
  }

  // Delete logs older than X days
  deleteLogsOlderThan(days) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    return UserIPLogModel.deleteMany({ createdAt: { $lt: cutoffDate } });
  }

  // Delete all logs for a user
  deleteLogsByUserId(userId) {
    return UserIPLogModel.deleteMany({ user: userId });
  }
};
