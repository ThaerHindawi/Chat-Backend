const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const ArticleSchema = new Schema({
  title: {
    type: String,
    required: true,
  },

  description: {
    type: String,
    default: "",
  },

  sling: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  icon: {
    type: String,
    default: "/assets/img/icon.webp",
  },

  text: {
    type: String,
    default: "",
  },

  tags: [
    {
      type: String,
    },
  ],

  metaDescription: {
    type: String,
    default: "",
  },

});

module.exports = mongoose.model("Article", ArticleSchema);
