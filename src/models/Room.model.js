const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const RoomSchema = new Schema({
  roomName: {
    type: String,
    required: true,
  },

  sling: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  description: {
    type: String,
  },

  icon: {
    type: String,
    default: "/assets/img/default_room.svg",
  },

  password: {
    type: String,
  },

  enable_ads_text: {
    type: Boolean,
    default: false,
  },

  status: {
    type: Number,
    default: 1,
  },

  private: {
    type: Boolean,
    default: false,
  },

  participants: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  kickUsersOut: [
    {
      userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },

      kickAt: {
        type: Date,
        default: Date.now,
      },

      kickTo: {
        type: Date,
        default: null,
      },
    },
  ],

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

  ads_text: {
    type: String,
    default: "",
  },

  greeting: {
    type: String,
    default: "",
  },

  priority: {
    type: Number,
    default: 1,
  },

  maxUsers: {
    type: Number,
    default: 1000,
  },

  memberOnly: {
    type: Boolean,
    default: false,
  },

  enable_video_call_button: {
    type: Boolean,
    default: false,
  },

  enable_audio_call_button: {
    type: Boolean,
    default: false,
  },

  manger: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },

  background_image: {
    type: String,
    default: "/assets/img/bg-default.png",
  },

  title: {
    type: String,
    default: "",
  },

  adminOnly: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model("Room", RoomSchema);