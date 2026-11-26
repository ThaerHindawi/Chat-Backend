const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const banIPSchema = new Schema({
  IP: {
    type: String,
    required: true,
    unique: true
  },
});

module.exports = mongoose.model('banIP', banIPSchema);