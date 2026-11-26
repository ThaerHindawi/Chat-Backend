const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const PageSEOSchema = new Schema({
  pageType: {
    type: String,
    required: true,
    unique: true,
  },

  title: {
    type: String,
    default: "",
  },

  description: {
    type: String,
    default: "",
  },

  metaDescription: {
    type: String,
    default: "",
  },
});

module.exports = mongoose.model("PageSEO", PageSEOSchema);
