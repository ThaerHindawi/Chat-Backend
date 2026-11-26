const express = require('express');
// const { validate, ValidationError, Joi } = require('express-validation')
const { validate, ValidationError, Joi } = require('express-validation');

const router = express.Router();
const usersController = require("./user.controller");
const usersValidation = require("./user.validation");
const {
    isAuthorized
} = require('../../middleware/auth/passport.auth');

const blockedUser = require('../../middleware/blockedUser');
const requireVerified = require('../../middleware/requireVerified');

const upload = require('../../middleware/fileUploads');

const accessControl = require('../../middleware/accessLevelsAPI');
const { IpLookupWithCountry } = require('../../middleware/IpLookup');
const bannedIP = require('../../middleware/bannedIP');

// Create a new User (needs country in body)
router.post("/", bannedIP, IpLookupWithCountry, usersController.createUser); 

// Update a User with id
router.put("/", isAuthorized, blockedUser, requireVerified, upload("images").single('icon'), usersController.update);

// update user image
router.put("/update-user-image", isAuthorized, blockedUser, requireVerified, upload("images").single('userImage'), usersController.updateUserImage);

//get current user 
router.get("/me/", isAuthorized, blockedUser, usersController.me);

// Retrieve a single User with id
router.get("/user/:id", isAuthorized, blockedUser, usersController.findOne);

// get all users
router.get("/", isAuthorized, blockedUser, usersController.findAllUsers); 

// get all users based on role
router.get("/users-role", isAuthorized, blockedUser, usersController.findAllUsersOfARole);

// search users by name (admin and superadmin only)
router.get("/search", isAuthorized, blockedUser, accessControl.admin, usersController.searchUsers);

// Delete own account (self-service)
router.delete("/me", isAuthorized, blockedUser, requireVerified, accessControl.guest, usersController.deleteMyAccount);

// Delete a User with id
router.delete("/user/:id", isAuthorized, blockedUser, accessControl.superAdmin, usersController.delete);

// Delete oldest guest users (default 1000, max 100000, specify ?limit=N)
router.delete("/guests/oldest", isAuthorized, blockedUser, accessControl.superAdmin, usersController.deleteOldestGuests);

// ban user by super admin and admin
router.post("/banned-user", isAuthorized, blockedUser, accessControl.admin, usersController.banUser);

// remove ban user
router.delete("/banned-user", isAuthorized, blockedUser, accessControl.admin, usersController.removeBanOnUser);

// view banned users
router.get("/banned-users", isAuthorized, blockedUser, accessControl.admin, usersController.getAllBannedUsers);

/**
 * do:
 *    4. edit user by admin
 */

// block another user
router.put("/block-user", isAuthorized, blockedUser, requireVerified, usersController.blockUser);

// remove blocked user
router.delete("/remove-blocked-user/:id", isAuthorized, blockedUser, requireVerified, usersController.removeBlockedUser);

// get contact list
router.get("/contact/list", isAuthorized, blockedUser, accessControl.guest, usersController.contactList);

// get contact list for user
router.get("/contact/list/user/:id", isAuthorized, blockedUser, accessControl.superAdmin, usersController.contactListForUser);

// add to contact list
router.put("/add/contact/list", isAuthorized, blockedUser, requireVerified, accessControl.guest, usersController.AddToContactList);

// get users you block
router.get("/blocked/by/me", isAuthorized, blockedUser, accessControl.guest, usersController.usersYouBlocked);

// get users that blocked you
router.get("/blocked/me", isAuthorized, blockedUser, accessControl.guest, usersController.usersBlockedYou);

// add otp info
router.post("/otp-info", isAuthorized, blockedUser, accessControl.superAdmin, usersController.addOtpInfo);

// find otp info
router.get("/otp-info", isAuthorized, blockedUser, accessControl.superAdmin, usersController.findOtpInfo);

// ban an IP address (admin and superadmin only)
router.post("/ban-ip", isAuthorized, blockedUser, accessControl.admin, usersController.banIP);

// ban user by their stored IP (admin and superadmin only)
router.post("/ban-user-ip", isAuthorized, blockedUser, accessControl.admin, usersController.banUserIP);

// unban an IP address (admin and superadmin only)
router.delete("/ban-ip", isAuthorized, blockedUser, accessControl.admin, usersController.unbanIP);

// get all banned IPs (admin and superadmin only)
router.get("/banned-ips", isAuthorized, blockedUser, accessControl.admin, usersController.getBannedIPs);

// delete all media messages from rooms and direct chats (superadmin only)
router.delete("/media/all", isAuthorized, blockedUser, accessControl.superAdmin, usersController.deleteAllMedia);

// get all IP logs (admin and superadmin only)
router.get("/ip-logs", isAuthorized, blockedUser, accessControl.admin, usersController.getIPLogs);

// get IP logs by user ID (admin and superadmin only)
router.get("/ip-logs/user/:userId", isAuthorized, blockedUser, accessControl.admin, usersController.getIPLogsByUser);

// get IP logs by IP address (admin and superadmin only)
router.get("/ip-logs/ip/:ip", isAuthorized, blockedUser, accessControl.admin, usersController.getIPLogsByIP);

// delete old IP logs (superadmin only, ?days=30 default)
router.delete("/ip-logs", isAuthorized, blockedUser, accessControl.superAdmin, usersController.deleteOldIPLogs);

// Encryption endpoints
// Setup encryption keys (generate if not exists)
router.post("/encryption/setup", isAuthorized, blockedUser, requireVerified, accessControl.guest, usersController.setupEncryption);

// Get current user's encryption keys
router.get("/encryption/keys", isAuthorized, blockedUser, accessControl.guest, usersController.getEncryptionKeys);

// Get another user's public key
router.get("/:userId/public-key", isAuthorized, blockedUser, accessControl.guest, usersController.getUserPublicKey);

module.exports = router;