const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const CommentSchema = new Schema({
  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const ConfessionSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },

  category: {
    type: Schema.Types.ObjectId,
    ref: "ConfessionCategory",
    required: true,
  },

  isReal: {
    type: Boolean,
    default: true,
  },

  story: {
    type: String,
    required: true,
  },

  photo: {
    type: String,
    default: "",
  },

  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  likes: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  dislikes: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  viewCount: {
    type: Number,
    default: 0,
  },

  comments: [CommentSchema],

  status: {
    type: Number,
    default: 1,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Confession", ConfessionSchema);
