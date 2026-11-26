const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const MaxFileSizeSchema = new Schema({
    maxFileSize: {
        type: Number,
        default: 1024 * 1024 * 16
    }
});

module.exports = mongoose.model('MaxFileSize', MaxFileSizeSchema);