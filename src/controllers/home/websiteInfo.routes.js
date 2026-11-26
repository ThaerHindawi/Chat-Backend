const express = require('express');
const router = express.Router();
const websiteInfoController = require('./websiteInfo.controller');
const accessControl = require('../../middleware/accessLevelsAPI');
const {
    isAuthorized
} = require('../../middleware/auth/passport.auth');

const upload = require('../../middleware/fileUploads');

// Get website info
router.get('/', websiteInfoController.getWebsiteInfo);

// Update website info (superAdmin only)
router.put('/', isAuthorized, accessControl.superAdmin, upload("website").fields([{ name: 'icon', maxCount: 1 }, { name: 'background_image', maxCount: 1 }]), websiteInfoController.updateWebsiteInfo);

module.exports = router;
