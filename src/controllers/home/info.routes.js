const express = require('express');
const router = express.Router();
const homeController = require('./info.controller');
const accessControl = require('../../middleware/accessLevelsAPI');
const {
    isAuthorized
} = require('../../middleware/auth/passport.auth');


const upload = require('../../middleware/fileUploads');
const pageSEORoutes = require('./pageSEO.routes');
const websiteInfoRoutes = require('./websiteInfo.routes');
const backupRoutes = require('./backup.routes');

// Get Home
router.get("/statistics", isAuthorized, accessControl.admin, homeController.getStatistics);

// get edit max file size page
router.get('/edit-max-file-size', isAuthorized, accessControl.superAdmin, homeController.getEditMaxFileSize);

// edit max file size that user can uploaded
router.post('/edit-max-file-size', isAuthorized, accessControl.superAdmin, homeController.editMaxFileSize);

// create FAQ
router.post('/FAQ', isAuthorized, accessControl.superAdmin, homeController.createFAQ);

// update FAQ
router.put('/FAQ', isAuthorized, accessControl.superAdmin, homeController.updateFAQ);

// delete FAQ
router.delete('/FAQ/:id', isAuthorized, accessControl.superAdmin, homeController.deleteFAQ);

// find all FAQs
router.get('/FAQ', homeController.findFAQs);

// create website settings
router.post('/website', isAuthorized, accessControl.superAdmin, upload("website").fields([{ name: 'icon', maxCount: 1 }, { name: 'background_image', maxCount: 1 }]), homeController.createWebsiteSettings);

// update website settings
router.put('/website', isAuthorized, accessControl.superAdmin, upload("website").fields([{ name: 'icon', maxCount: 1 }, { name: 'background_image', maxCount: 1 }]), homeController.updateWebsiteSettings);

// find website settings
router.get('/website', homeController.findWebsiteSettings); 

// create article
router.post('/article', isAuthorized, accessControl.superAdmin, upload("articles/icons").single('icon'), homeController.createArticle);

// update article
router.put('/article/:id', isAuthorized, accessControl.superAdmin, upload("articles/icons").single('icon'), homeController.updateArticle);

// find articles
router.get('/articles', homeController.findArticles);

// find article
router.get('/article/:sling', homeController.findArticle);

// delete article
router.delete('/article/:id', isAuthorized, accessControl.superAdmin, homeController.deleteArticle);

// Generate Sitemap
router.post('/generate-sitemap', isAuthorized, accessControl.superAdmin, homeController.generateSitemap);


// create partner
router.post('/partner', isAuthorized, accessControl.superAdmin, upload("partners/icons").single('icon'), homeController.createPartner);

// update partner
router.put('/partner/:id', isAuthorized, accessControl.superAdmin, upload("partners/icons").single('icon'), homeController.updatePartner);

// find partners
router.get('/partners', homeController.findPartners);

// delete partner
router.delete('/partner/:id', isAuthorized, accessControl.superAdmin, homeController.deletePartner);

// contact us (public - for guests)
router.post('/contact-us', homeController.contactUs);

// contact us (authenticated - for logged-in users)
router.post('/contact-us/user', isAuthorized, homeController.contactUsAuthenticated);

// get all the inquiry from the contact us
router.get('/contact-us', isAuthorized, homeController.getAllInquiriesFromContactUs);

// delete contact us inquiry by id
router.delete('/contact-us/:id', isAuthorized, accessControl.superAdmin, homeController.deleteContactUs);

//serve sitemap
// router.get('/sitemap', homeController.sitemap);

// terms and conditions
router.get('/terms-of-service', homeController.terms);

// privacy policy
router.get('/privacy-policy', homeController.privacyPolicy);

// about chat
router.get('/about', homeController.about);

// features
router.get('/features', homeController.features);

// support
router.get('/support', homeController.support);

// App Version Management
// Get current app version requirements
router.get('/app-version', homeController.getAppVersion);

// Update app version requirements (admin only)
router.post('/app-version', isAuthorized, accessControl.superAdmin, homeController.updateAppVersion);

// Check if app version needs update (public endpoint for app to check)
router.get('/app-version/check/:version', homeController.checkAppVersionUpdate);

// Page SEO routes
// router.use('/page-seo', pageSEORoutes);

// Website Info routes
router.use('/website-info', websiteInfoRoutes);

// Backup routes
router.use('/backup', backupRoutes);

// Force logout all connected users (super admin only)
router.post('/force-logout-all', isAuthorized, accessControl.superAdmin, homeController.forceLogoutAll);

module.exports = router;