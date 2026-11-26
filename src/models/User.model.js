const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const UserSchema = new Schema({
  username: {
    type: String,
    minLength: 3,
    required: true,
    trim: true,
  },

  email: {
    type: String,
    lowercase: true,
    trim: true,
    index: {
      unique: true,
      partialFilterExpression: {
        email: {
          $type: "string",
        },
      },
    },
  },

  emailVerified: {
    type: Boolean,
    default: false,
  },

  password: {
    type: String,
    minLength: 8,
    default: "12345678",
  },

  birthday: {
    type: String,
    default: "",
  },

  role: {
    type: String,
    require: true,
    enum: ["GUEST", "USER", "ADMIN", "SUPER_ADMIN"],
  },

  gender: {
    type: String,
    enum: ["Male", "Female", "Other"],
    default: "Male",
  },

  icon: {
    type: String,
    default: "/assets/img/default.webp",
  },

  country: {
    type: String,
    default: "",
  },

  rooms: [
    {
      type: Schema.Types.ObjectId,
      ref: "Room",
    },
  ],

  blockedUsers: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  usersBlockedMe: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  google: {
    type: String,
    default: "",
  },

  googleTokens: Array,

  fcmToken: {
    type: String,
    default: "",
  },

  fcmTokens: [{
    type: String,
    default: "",
  }],

  deleted: {
    type: Boolean,
    default: false,
  },

  status: {
    type: Number,
    default: 1,
  },

  online: {
    type: Boolean,
    default: false,
  },

  ip: {
    type: String,
    default: "",
  },

  lastSeen: {
    type: Date,
    default: Date.now,
  },

  streaming: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },

  deletedAt: {
    type: Date,
  },

  seen: {
    type: Date,
  },

  description: {
    type: String,
  },

  background_image: {
    type: String,
    default: "/assets/img/bg-default.png",
  },

  encryption: {
    publicKey: {
      type: String,
      default: "",
    },
    privateKey: {
      type: String,
      default: "",
    },
    createdAt: {
      type: Date,
    },
  },
});

module.exports = mongoose.model("User", UserSchema);
