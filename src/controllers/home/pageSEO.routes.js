const express = require("express");
const router = express.Router();
const pageSEOController = require("./pageSEO.controller");
const accessControl = require("../../middleware/accessLevelsAPI");
const { isAuthorized } = require("../../middleware/auth/passport.auth");

// Get all page SEO data
router.get("/", pageSEOController.getAllPageSEO);

// Get SEO for a specific page
router.get("/:pageType", pageSEOController.getPageSEO);

// Update SEO for a specific page (superAdmin only)
router.put(
  "/:pageType",
  isAuthorized,
  accessControl.superAdmin,
  pageSEOController.updatePageSEO
);

module.exports = router;
