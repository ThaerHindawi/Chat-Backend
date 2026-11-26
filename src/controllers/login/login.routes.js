const express = require('express');
const { validate, ValidationError, Joi } = require('express-validation')


const router = express.Router();
const loginController = require("./login.controller");
const loginValidation = require("./login.validation");
const {
    isAuthorized
} = require('../../middleware/auth/passport.auth');

const { IpLookup, IpLookupWithCountry } = require('../../middleware/IpLookup');

const blockedUser = require('../../middleware/blockedUser');
const bannedIP = require('../../middleware/bannedIP');

// Login (IpLookup after validation to avoid body pollution)
router.post("/", bannedIP, validate(loginValidation.Login), IpLookup, loginController.login);

// Login with google
router.post("/google", bannedIP, IpLookupWithCountry, loginController.loginWithGoogle);

// logout
router.delete("/", isAuthorized, blockedUser, loginController.logout);

// guest login (needs country in body)
router.post("/guest", bannedIP, IpLookupWithCountry, loginController.guestLogin);

// verify email
router.post('/verify-email', isAuthorized, loginController.verifyEmail);

// resend verification email
router.post('/resend-verification', isAuthorized, loginController.resendVerificationEmail);

// forget password
router.post('/forgot-password', loginController.forgotPassword);

// request reset password
router.post('/request-reset-password', loginController.requestResetPassword);

// reset new password
router.post('/reset-new-password', loginController.resetNewPassword);

module.exports = router;