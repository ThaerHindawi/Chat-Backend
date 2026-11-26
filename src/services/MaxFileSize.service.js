const MaxFileSizeModel = require('../models/MaxFileSize.model');

module.exports = class MaxFileSize {
    constructor() {}

    // create max file size
    createMaxFileSize(info) {
        const result = MaxFileSizeModel.create(info);
        return result;
    }

    findMaxFileSize() {
        const result = MaxFileSizeModel.findOne({});
        return result;
    }

    updateMaxFileSize(maxFileSizeId, info) {
        const result = MaxFileSizeModel.findOneAndUpdate({
            _id: maxFileSizeId
        }, info, {
            new: true
        });
        return result;
    }
};