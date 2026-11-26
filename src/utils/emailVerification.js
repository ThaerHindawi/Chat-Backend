const PlunkEmail = require('../services/PlunkEmail.service');
const plunkEmail = new PlunkEmail();
const OTP = require('../services/OTP.service');
const otp = new OTP();

exports.emailVerification = async (email, type = "reset") => {
    const code = random(6);
    try {
        // Delete any existing OTPs for this email to prevent stale duplicates
        await otp.deleteOTPByEmail(email);

        // Send email via Plunk
        if (type === "verify") {
            await plunkEmail.sendVerificationEmail(email, code);
        } else {
            await plunkEmail.sendPasswordResetEmail(email, code);
        }

        // Save OTP to database
        const result = await otp.createOTP({
            email: email,
            code: code,
        });
        console.log(result);
    } catch (err) {
        console.log(err);
    }
};

const random = (length = 8) => {
    return Math.random().toString(16).substring(2, length + 2);
};
