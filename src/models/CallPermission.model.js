const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const CallPermissionSchema = new Schema({
    // The user who initiated the request
    requester: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    // The user who receives the request
    target: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    // Status of the permission request
    status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: 'pending'
    },

    // When the request was accepted (if accepted)
    acceptedAt: {
        type: Date
    },

    // When the request was rejected (if rejected)
    rejectedAt: {
        type: Date
    }
}, {
    timestamps: true
});

// Index for finding requests by requester
CallPermissionSchema.index({ requester: 1, status: 1 });

// Index for finding requests by target
CallPermissionSchema.index({ target: 1, status: 1 });

// Unique compound index to prevent duplicate requests between same users
// Only one permission record can exist between two users (in either direction)
CallPermissionSchema.index(
    { requester: 1, target: 1 },
    { unique: true }
);

// Index for finding accepted permissions (for call validation)
CallPermissionSchema.index({ status: 1 });

module.exports = mongoose.model('CallPermission', CallPermissionSchema);
