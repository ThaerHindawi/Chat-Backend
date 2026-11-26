const ReportModel = require("../models/Report.model");

module.exports = class Report {
  constructor() {}

  // create Report
  createReport(Report) {
    const result = ReportModel.create(Report);
    return result;
  }

  // find Report
  findAllReports() {
    const result = ReportModel.find({})
      .populate("reporter", {
        id: 1,
        username: 1,
      })
      .populate("against", {
        id: 1,
        username: 1,
      });
    return result;
  }

  // find Report
  findReports(id) {
    const result = ReportModel.findOne({
      _id: id,
    });
    return result;
  }

  // update Report
  updateReports(Report) {
    const result = ReportModel.findOneAndUpdate(
      {
        _id: Report.id,
      },
      {
        Report,
      }
    );
    return result;
  }

  findMessageReports() {
    const result = ReportModel.find({
      reportType: "message",
      status: "pending",
    })
      .populate("reporter", { id: 1, username: 1 })
      .populate("against", { id: 1, username: 1 })
      .populate("messageId", {
        body: 1,
        text: 1,
        attachmentType: 1,
        createdAt: 1,
        sender: 1,
      })
      .sort({ createdAt: -1 });
    return result;
  }

  updateReportStatus(id, status) {
    const result = ReportModel.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );
    return result;
  }

  // delete Report
  deleteReport(id) {
    const result = ReportModel.deleteOne({
      _id: id,
    });
    return result;
  }
};
