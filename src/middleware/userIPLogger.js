const UserIPLogService = require("../services/UserIPLog.service");
const userIPLogService = new UserIPLogService();

/**
 * Global middleware to log IP addresses for authenticated users only.
 * This middleware should be applied after authentication middleware.
 * It will not affect routes that don't require login (req.user will be undefined).
 */
const userIPLogger = async (req, res, next) => {
  try {
    // Only log if user is authenticated
    if (req.user && req.user._id) {
      // Get IP from various sources (handles proxies)
      const ip =
        req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
        req.headers["x-real-ip"] ||
        req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        req.ip ||
        "unknown";

      const endpoint = req.originalUrl || req.url;
      const method = req.method;
      const userAgent = req.headers["user-agent"] || "";

      // Log asynchronously without blocking the request
      userIPLogService
        .createLog(req.user._id, ip, endpoint, method, userAgent)
        .catch((err) => {
          console.error("Error logging user IP:", err);
        });
    }
  } catch (err) {
    // Don't block the request if logging fails
    console.error("Error in userIPLogger middleware:", err);
  }

  return next();
};

module.exports = userIPLogger;
