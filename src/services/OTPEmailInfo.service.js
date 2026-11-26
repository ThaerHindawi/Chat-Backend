const oTPEmailInfo = require('../models/OTPEmailInfo.model');

module.exports = class OTPEmailInfo {
    constructor() {}

    // create OTP with email and password entered by super admin
    // so if one of the admin or even super admin forgot his passpord 
    // OTP will be sent using this email 
    // we need password to login into email
    createOTPInfo(OTPInfo) {
        const result = oTPEmailInfo.create(OTPInfo);
        return result;
    }

    // find all otp it will be one 
    findOTPInfo() {
        const result = oTPEmailInfo.find({});
        return result;
    }

    // update otp by otp Id
    updateOTPInfo(OTPInfo_ID, OTPInfo) {
        const result = oTPEmailInfo.findOneAndUpdate({
            _id: OTPInfo_ID,
        }, OTPInfo, {
            new: true
        });
        return result;
    }

};