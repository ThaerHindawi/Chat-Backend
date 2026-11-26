const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const BannedIPSchema = new Schema({
  ip: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  reason: {
    type: String,
    default: "",
  },

  bannedBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("BannedIP", BannedIPSchema);
