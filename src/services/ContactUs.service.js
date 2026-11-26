const ContactUsModel = require("../models/ContactUs.model");

module.exports = class ContactUs {
  constructor() {}

  // create ContactUs
  createContactUs(ContactUs) {
    const result = ContactUsModel.create(ContactUs);
    return result;
  }

  // find ContactUss
  findContactUs(limit, skip = 0) {
    const result = ContactUsModel.find({})
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip);
    return result;
  }

  // find all sling ContactUss
  findAllSlingContactUs() {
    const result = ContactUsModel.find({}, {
      sling: 1
    });
    return result;
  } 

  // find ContactUs
  findContactUsById(id) {
    const result = ContactUsModel.findOne({
      _id: id,
    });
    return result;
  }

  // find ContactUs
  findContactUsBySling(sling) {
    const result = ContactUsModel.findOne({
      sling: sling,
    });
    return result;
  }

  // update ContactUs
  updateContactUs(id, ContactUs) {
    console.log(ContactUs);
    const result = ContactUsModel.findOneAndUpdate(
      {
        _id: id,
      },
      ContactUs,
      {
        new: true,
      }
    );
    return result;
  }

  // delete ContactUs
  deleteContactUs(id) {
    const result = ContactUsModel.findOneAndDelete({
      _id: id,
    });
    return result;
  }

  countAllContactUs() {
    const result = ContactUsModel.countDocuments({});
    return result;
  }
};
