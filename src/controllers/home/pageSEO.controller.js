const PageSEOService = require("../../services/PageSEO.service");

const pageSEOService = new PageSEOService();

exports.getPageSEO = async (req, res) => {
  try {
    const { pageType } = req.params;

    const result = await pageSEOService.findByPageType(pageType);

    if (!result) {
      return res.status(404).send({ error: "Page SEO not found" });
    }

    return res.send(result);
  } catch (err) {
    return res.status(400).send({ error: "Error fetching page SEO" });
  }
};

exports.getAllPageSEO = async (req, res) => {
  try {
    const results = await pageSEOService.findAll();

    // Transform array to object keyed by pageType
    const response = {};
    for (const item of results) {
      response[item.pageType] = item;
    }

    return res.send(response);
  } catch (err) {
    return res.status(400).send({ error: "Error fetching all page SEO" });
  }
};

exports.updatePageSEO = async (req, res) => {
  try {
    const { pageType } = req.params;

    const existing = await pageSEOService.findByPageType(pageType);

    const updateData = {
      pageType,
      title: req.body.title !== undefined
        ? req.body.title
        : (existing?.title || ""),
      description: req.body.description !== undefined
        ? req.body.description
        : (existing?.description || ""),
      metaDescription: req.body.metaDescription !== undefined
        ? req.body.metaDescription
        : (existing?.metaDescription || ""),
    };

    const result = await pageSEOService.updateByPageType(pageType, updateData);

    return res.send(result);
  } catch (err) {
    return res.status(400).send({ error: "Error updating page SEO" });
  }
};
