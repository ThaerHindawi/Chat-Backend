const PageSEOModel = require("../models/PageSEO.model");

module.exports = class PageSEOService {
  constructor() {}

  createPageSEO(info) {
    return PageSEOModel.create(info);
  }

  findByPageType(pageType) {
    return PageSEOModel.findOne({ pageType });
  }

  findAll() {
    return PageSEOModel.find({});
  }

  updateByPageType(pageType, data) {
    return PageSEOModel.findOneAndUpdate(
      { pageType },
      data,
      { new: true, upsert: true }
    );
  }
};
