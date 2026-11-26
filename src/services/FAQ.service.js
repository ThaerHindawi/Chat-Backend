const FAQModel = require("../models/FAQ.model");

module.exports = class FAQ {
  constructor() {}

  // create FAQ
  createFAQ(FAQ) {
    const result = FAQModel.create(FAQ);
    return result;
  }

  // find FAQ
  findFAQs() {
    const result = FAQModel.find({});
    return result;
  }

  // find FAQ
  updateFAQs(faq) {
    const result = FAQModel.findOneAndUpdate(
      {
        _id: faq.id,
      },
      {
        $set: {
          question: faq.question,
          answer: faq.answer,
        },
      }
    );
    return result;
  }

  // delete FAQ
  deleteFAQ(id) {
    const result = FAQModel.deleteOne({
      _id: id,
    });
    return result;
  }
};
