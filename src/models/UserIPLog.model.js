const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const UserIPLogSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },

  ip: {
    type: String,
    required: true,
    index: true,
  },

  country: {
    type: String,
    default: "",
  },

  userAgent: {
    type: String,
    default: "",
  },

  endpoint: {
    type: String,
    default: "",
  },

  method: {
    type: String,
    default: "",
  },

  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Compound index for efficient querying
UserIPLogSchema.index({ user: 1, createdAt: -1 });
UserIPLogSchema.index({ ip: 1, createdAt: -1 });

module.exports = mongoose.model("UserIPLog", UserIPLogSchema);
