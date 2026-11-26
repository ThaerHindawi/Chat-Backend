const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const ReportSchema = new Schema({
  reporter: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  against: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },

  reportType: {
    type: String,
    enum: ["user", "message"],
    default: "user",
  },

  messageId: {
    type: Schema.Types.ObjectId,
    refPath: "messageType",
  },

  messageType: {
    type: String,
    enum: ["DirectChat", "ChatRoom"],
  },

  roomId: {
    type: Schema.Types.ObjectId,
    ref: "Room",
  },

  status: {
    type: String,
    enum: ["pending", "dismissed"],
    default: "pending",
  },

  description: {
    type: String,
    required: true,
    default: "",
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Report", ReportSchema);
