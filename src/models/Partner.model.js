const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const PartnerSchema = new Schema({
  title: {
    type: String,
    required: true,
  },

  description: {
    type: String,
    default: "",
  },

  link: {
    type: String,
    required: true,
  },

  icon: {
    type: String,
    default: "/assets/img/icon.webp",
  },
});

module.exports = mongoose.model("Partner", PartnerSchema);
