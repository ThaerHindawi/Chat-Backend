const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const WebsiteSettingsSchema = new Schema({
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

  loginTitle: {
    type: String,
    default: "",
  },

  loginDescription: {
    type: String,
    default: "",
  },

  loginMetaDescription: {
    type: String,
    default: "",
  },

  guestLoginTitle: {
    type: String,
    default: "",
  },

  guestLoginDescription: {
    type: String,
    default: "",
  },

  guestLoginMetaDescription: {
    type: String,
    default: "",
  },

  signUpTitle: {
    type: String,
    default: "",
  },

  signUpDescription: {
    type: String,
    default: "",
  },

  signUpMetaDescription: {
    type: String,
    default: "",
  },

  chatDescription: {
    type: String,
    default: "",
  },

  chatMetaDescription: {
    type: String,
    default: "",
  },

  articlesTitle: {
    type: String,
    default: "",
  },

  articlesDescription: {
    type: String,
    default: "",
  },

  articlesMetaDescription: {
    type: String,
    default: "",
  },

  partnerTitle: {
    type: String,
    default: "",
  },

  partnerDescription: {
    type: String,
    default: "",
  },

  partnerMetaDescription: {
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

module.exports = mongoose.model("WebsiteSettings", WebsiteSettingsSchema);
