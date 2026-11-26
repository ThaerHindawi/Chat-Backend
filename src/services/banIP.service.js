const banIPModel = require('../models/banIP');

module.exports = class banIP {
    constructor() {}
    
    // add IP to Blacklist
    addIPToBlackList(banIPInfo) {
        const result = banIPModel.create(banIPInfo);
        return result;
    }

    // find all banned IP
    findAllBanIP() {
        const result = banIPModel.find({});
        return result;
    }

    // check IP if exists
    exists(IP) {
        const result = banIPModel.exists({
            IP: IP
        });
        return result;
    }

    // remove IP from blacklist
    removeIPFromBlacklist(IPid) {
        const result = banIPModel.deleteOne({
            _id: IPid
        });
        return result;
    }
};