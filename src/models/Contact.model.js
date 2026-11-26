const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ContactSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  unread_messages: { type: Number, default: 0 },
  last_message: { type: Schema.Types.ObjectId, ref: "DirectChat" },
  lastMessageAt: { type: Date },
});

ContactSchema.index({ owner: 1, user: 1 }, { unique: true });
ContactSchema.index({ owner: 1, lastMessageAt: -1 });

module.exports = mongoose.model("Contact", ContactSchema);
