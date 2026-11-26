const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const ContactUsSchema = new Schema({
  email: {
    type: String,
    required: true,
  },

  message: {
    type: String,
    default: "",
  },

  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
});

module.exports = mongoose.model("ContactUs", ContactUsSchema);
