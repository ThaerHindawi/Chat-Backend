const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const UserFolderSchema = new Schema({
    UserFolder: {
        type: String,
    }
});

module.exports = mongoose.model('UserFolder', UserFolderSchema);