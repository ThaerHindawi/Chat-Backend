const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const TokenSchema = new Schema({
  token: {
    type: String,
    required: true,
  },

  status: {
    type: Number,
    default: 1,
  },

  type: {
    type: String,
    enum: ["login", "reset"],
    default: "login",
  },

  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },

  createdAt: {
    type: Date,
    default: Date.now,
    // expires: 3600,
  },

  deletedAt: { type: Date, expires: 0 },
});

module.exports = mongoose.model("Token", TokenSchema);
