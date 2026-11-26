const BannedIPService = require("../services/BannedIP.service");
const bannedIPService = new BannedIPService();

const bannedIP = async (req, res, next) => {
  try {
    const ip = req.ip;
    const isBanned = await bannedIPService.isIPBanned(ip);

    if (isBanned) {
      return res.status(403).send({
        error: "access_denied_ip_banned",
      });
    }

    return next();
  } catch (err) {
    console.log("Error checking banned IP:", err);
    return next();
  }
};

module.exports = bannedIP;
