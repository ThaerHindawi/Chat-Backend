const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const ChatRoomSchema = mongoose.Schema({
  roomId: {
    type: Schema.Types.ObjectId,
    ref: "Room",
    index: true,
  },

  sender: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },

  reply: {
    type: Schema.Types.ObjectId,
    ref: "ChatRoom",
  },

  attachmentType: {
    type: String,
  },

  body: {
    type: String,
  },

  text: {
    type: String,
    default: "",
  },

  status: {
    type: Number,
    default: 1,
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
});

module.exports = mongoose.model("ChatRoom", ChatRoomSchema);
