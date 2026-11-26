const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const DirectChatSchema = mongoose.Schema({
    sender: {
        type: Schema.Types.ObjectId,
        ref: 'User'
    },

    receiver: {
        type: Schema.Types.ObjectId,
        ref: 'User'
    },

    reply: {
        type: Schema.Types.ObjectId,
        ref: 'DirectChat'
    },

    attachmentType: {
        type: String
    },

    body: {
        type: String
    },

    text: {
        type: String,
        default: ''
    },

    status: {
		type: Number,
		default: 1
	},

    read: {
        type: Boolean,
        default: false
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

    updatedAt: {
        type: Date,
        default: Date.now
    },

    deletedAt: {
        type: Date
    },

    encrypted: {
        type: Boolean,
        default: false
    },

    encryptedFileKey: {
        type: String
    },

    senderEncryptedFileKey: {
        type: String
    },

    fileNonce: {
        type: String
    },

    keyNonce: {
        type: String
    },

    senderKeyNonce: {
        type: String
    },
});

// Compound index for efficient querying of conversations
// Covers both directions of sender/receiver lookups and optimizes sort by _id
DirectChatSchema.index({ sender: 1, receiver: 1, _id: -1 });
DirectChatSchema.index({ receiver: 1, sender: 1, _id: -1 });

module.exports = mongoose.model('DirectChat', DirectChatSchema);