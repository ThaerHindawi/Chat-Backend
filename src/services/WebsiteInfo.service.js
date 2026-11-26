const WebsiteInfoModel = require("../models/WebsiteInfo.model");

module.exports = class WebsiteInfoService {
  constructor() {}

  create(info) {
    return WebsiteInfoModel.create(info);
  }

  find() {
    return WebsiteInfoModel.findOne({});
  }

  update(data) {
    return WebsiteInfoModel.findOneAndUpdate(
      {},
      data,
      { new: true, upsert: true }
    );
  }
};
