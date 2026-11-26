const UserIPLogService = require("../services/UserIPLog.service");
const { lookup } = require("geoip-lite");

const userIPLogService = new UserIPLogService();

// Country map for IP lookup
const countryMap = {
  AF: "Afghanistan", AL: "Albania", DZ: "Algeria", US: "United States of America",
  GB: "United Kingdom", DE: "Germany", FR: "France", IT: "Italy", ES: "Spain",
  CA: "Canada", AU: "Australia", JP: "Japan", CN: "China", IN: "India",
  BR: "Brazil", RU: "Russian Federation", MX: "Mexico", KR: "Korea, Republic of",
  SA: "Saudi Arabia", AE: "United Arab Emirates", EG: "Egypt", TR: "Turkey",
  ID: "Indonesia", PK: "Pakistan", BD: "Bangladesh", NG: "Nigeria", PH: "Philippines",
  VN: "Viet Nam", TH: "Thailand", MY: "Malaysia", SG: "Singapore", NL: "Netherlands",
  BE: "Belgium", SE: "Sweden", NO: "Norway", DK: "Denmark", FI: "Finland",
  PL: "Poland", UA: "Ukraine", RO: "Romania", CZ: "Czechia", GR: "Greece",
  PT: "Portugal", HU: "Hungary", AT: "Austria", CH: "Switzerland", IE: "Ireland",
  NZ: "New Zealand", ZA: "South Africa", AR: "Argentina", CL: "Chile", CO: "Colombia",
  PE: "Peru", VE: "Venezuela", IL: "Israel", IQ: "Iraq", IR: "Iran",
  JO: "Jordan", KW: "Kuwait", LB: "Lebanon", OM: "Oman", QA: "Qatar",
  SY: "Syrian Arab Republic", YE: "Yemen", GM: "Gambia",
};

/**
 * Global middleware to log IP addresses for authenticated users only.
 * This middleware runs on every request but only logs when req.user exists.
 * It uses res.on('finish') to log AFTER the response is complete,
 * at which point req.user has been set by isAuthorized middleware.
 */
const ipLogger = (req, res, next) => {
  // Log after response finishes (when req.user is set by auth middleware)
  res.on("finish", () => {
    // Only log if user is authenticated
    if (req.user && req.user._id) {
      // Run logging asynchronously to not slow down anything
      setImmediate(async () => {
        try {
          const ip = req.ip;
          const geoData = lookup(ip);
          const country = geoData ? (countryMap[geoData.country] || geoData.country) : "";

          const logData = {
            user: req.user._id,
            ip: ip,
            country: country,
            userAgent: req.get("User-Agent") || "",
            endpoint: req.originalUrl || req.url,
            method: req.method,
          };

          await userIPLogService.createLog(logData);
        } catch (err) {
          // Silently fail - don't break the app if logging fails
          console.error("IP logging error:", err.message);
        }
      });
    }
  });

  next();
};

module.exports = ipLogger;
