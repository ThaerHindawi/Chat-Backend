const WebsiteSettingsModel = require('../models/WebsiteSettings.model');

module.exports = class WebsiteSettings {
    constructor() {}

    // create max file size
    createWebsiteSettings(info) {
        const result = WebsiteSettingsModel.create(info);
        return result;
    }

    findWebsiteSettings() {
        const result = WebsiteSettingsModel.find({});
        return result;
    }

    updateWebsiteSettings(WebsiteSettings) {
        const result = WebsiteSettingsModel.findOneAndUpdate({
            _id: WebsiteSettings.id
        }, WebsiteSettings, {
            new: true
        });
        return result;
    }
};