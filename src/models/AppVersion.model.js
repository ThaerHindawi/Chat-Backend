const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const AppVersionSchema = new Schema({
  minimumVersion: {
    type: String,
    required: true,
    default: "1.0.0"
  },
  
  currentVersion: {
    type: String,
    required: true,
    default: "1.0.0"
  },
  
  forceUpdate: {
    type: Boolean,
    default: false
  },
  
  updateMessage: {
    type: String,
    default: "Please update to the latest version for better experience."
  },
  
  downloadUrl: {
    type: String,
    default: "https://play.google.com/store/apps/details?id=your.app.package"
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("AppVersion", AppVersionSchema); 