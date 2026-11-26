const PartnerModel = require("../models/Partner.model");

module.exports = class Partner {
  constructor() {}

  // create Partner
  createPartner(Partner) {
    const result = PartnerModel.create(Partner);
    return result;
  }

  // find Partners
  findPartners(limit = 20, skip = 0) {
    const result = PartnerModel.find({})
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip);
    return result;
  }

  // find Partner
  findPartnerById(id) {
    const result = PartnerModel.findOne({
      _id: id,
    });
    return result;
  }

  // update Partner
  updatePartner(id, Partner) {
    console.log(Partner);
    const result = PartnerModel.findOneAndUpdate(
      {
        _id: id,
      },
      Partner,
      {
        new: true,
      }
    );
    return result;
  }

  // delete Partner
  deletePartner(id) {
    const result = PartnerModel.findOneAndDelete({
      _id: id,
    });
    return result;
  }

  countAllPartners() {
    const result = PartnerModel.countDocuments({});
    return result;
  }
};
