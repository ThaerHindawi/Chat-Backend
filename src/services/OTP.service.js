const OTPEmailInfoModel = require('../models/OTP.model');

module.exports =  class OTP {
    constructor() {}   
    
    // create OTP
    createOTP(otp) {
        const result = OTPEmailInfoModel.create(otp);
        return result;
    }

    // find OTP
    findOTP(code) {
        const result = OTPEmailInfoModel.findOne({
            code: code
        });
        return result;
    }

    // exists OTP
    existsOTP(code) {
        const result = OTPEmailInfoModel.exists({
            code: code
        });
        return result;
    }

    // delete OTP
    deleteOTP(code) {
        const result = OTPEmailInfoModel.deleteOne({
            code: code
        });
        return result;
    }

    // delete all OTPs for an email
    deleteOTPByEmail(email) {
        return OTPEmailInfoModel.deleteMany({ email: email });
    }
};
