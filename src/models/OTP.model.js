const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const OTPSchema = new Schema({
	email: {
		type: String,
        required: true,
	},

    code: {
        type: String,
        required: true,
        unique: true,
    },

    createdAt: {
        type: Date,
        default: Date.now,
        expires: 600,
    },
});

module.exports = mongoose.model('OTP', OTPSchema);