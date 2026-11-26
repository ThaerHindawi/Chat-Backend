const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const WebsiteInfoSchema = new Schema({
  name: {
    type: String,
    minLength: 3,
    required: true,
    trim: true,
  },

  email: {
    type: String,
  },

  description: {
    type: String,
    default: "",
  },

  metaDescription: {
    type: String,
    default: "",
  },

  site_name: {
    type: String,
    default: "",
  },

  websiteURL: {
    type: String,
    default: "",
  },

  icon: {
    type: String,
    default: "/assets/img/default.webp",
  },

  backgroundImage: {
    type: String,
    default: "/assets/img/default.webp",
  },

  control_maximum_cache_messages: {
    type: Number,
    default: 1,
  },

  twitter: {
    type: String,
    default: "",
  },

  keywords: [
    {
      type: String,
    },
  ],
});

module.exports = mongoose.model("WebsiteInfo", WebsiteInfoSchema);
