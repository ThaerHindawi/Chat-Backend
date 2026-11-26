const WebsiteInfoService = require("../../services/WebsiteInfo.service");

const websiteInfoService = new WebsiteInfoService();

exports.getWebsiteInfo = async (req, res) => {
  try {
    const result = await websiteInfoService.find();

    if (!result) {
      return res.status(404).send({ error: "Website info not found" });
    }

    return res.send(result);
  } catch (err) {
    console.error(err);
    return res.status(400).send({ error: "Error fetching website info" });
  }
};

exports.updateWebsiteInfo = async (req, res) => {
  try {
    const existing = await websiteInfoService.find();

    const updateData = {
      name: req.body.name !== undefined
        ? req.body.name
        : (existing?.name || ""),
      email: req.body.email !== undefined
        ? req.body.email
        : (existing?.email || ""),
      description: req.body.description !== undefined
        ? req.body.description
        : (existing?.description || ""),
      metaDescription: req.body.metaDescription !== undefined
        ? req.body.metaDescription
        : (existing?.metaDescription || ""),
      site_name: req.body.site_name !== undefined
        ? req.body.site_name
        : (existing?.site_name || ""),
      websiteURL: req.body.websiteURL !== undefined
        ? req.body.websiteURL
        : (existing?.websiteURL || ""),
      icon: req.files && req.files["icon"]
        ? `/website/${req.user.id}/${req.files["icon"][0].filename}`
        : (existing?.icon || "/assets/img/default.webp"),
      backgroundImage: req.files && req.files["background_image"]
        ? `/website/${req.user.id}/${req.files["background_image"][0].filename}`
        : (existing?.backgroundImage || "/assets/img/default.webp"),
      control_maximum_cache_messages: req.body.control_maximum_cache_messages !== undefined
        ? req.body.control_maximum_cache_messages
        : (existing?.control_maximum_cache_messages || 1),
      twitter: req.body.twitter !== undefined
        ? req.body.twitter
        : (existing?.twitter || ""),
      keywords: req.body.keywords !== undefined
        ? req.body.keywords
        : (existing?.keywords || []),
    };

    const result = await websiteInfoService.update(updateData);

    return res.send(result);
  } catch (err) {
    console.error(err);
    return res.status(400).send({ error: "Error updating website info" });
  }
};
