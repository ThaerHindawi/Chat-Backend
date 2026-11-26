const { SitemapStream, streamToPromise } = require("sitemap");
const { Readable } = require("stream");
const fs = require("fs");
const fsPromises = require("fs/promises");
const path = require("path");

const User = require("../../services/User.service");
const Room = require("../../services/Room.service");
const MaxFileSize = require("../../services/MaxFileSize.service");
const FAQService = require("../../services/FAQ.service");
const WebsiteSettings = require("../../services/WebsiteSettings.service");
const Article = require("../../services/Article.service");
const Partner = require("../../services/Partner.service");
const ContactUs = require("../../services/ContactUs.service");
const AppVersion = require("../../services/AppVersion.service");
const limitAndSkipValidation = require("../../utils/limitAndSkipValidation");
const { getIO } = require("../../utils/sockets.utils");

const users = new User();
const rooms = new Room();
const maxFileSize = new MaxFileSize();
const FAQ = new FAQService();
const websiteSettings = new WebsiteSettings();
const articles = new Article();
const partners = new Partner();
const contactUs = new ContactUs();
const appVersion = new AppVersion();

exports.getStatistics = async (req, res) => {
  let countAllUsers;
  let countAllGuests;
  let countAllRooms;
  let countAllOnlineUsers;
  console.log("info");
  countAllUsers = await users.countAllUsers();
  countAllGuests = await users.countAllGuests();
  // countAllRooms = await rooms.countAllRooms();
  countAllOnlineUsers = await users.countAllOnlineUsers();

  return res.send({
    countAllUsers: countAllUsers,
    countAllGuests: countAllGuests,
    countAllOnlineUsers: countAllOnlineUsers,
  });
};

exports.getEditMaxFileSize = async (req, res) => {
  const fileSize = await maxFileSize.findMaxFileSize();
  res.send({
    id: fileSize._id,
    maxFileSize: `${fileSize.maxFileSize / (1024 * 1024)}MB`,
  });
};

exports.editMaxFileSize = async (req, res) => {
  const fileSize = parseFloat(req.body.maxFileSize);
  const maxFileSizeId = req.body.id;
  if (!isNaN(fileSize) && fileSize >= 0.01) {
    await maxFileSize.updateMaxFileSize(maxFileSizeId, {
      maxFileSize: 1024 * 1024 * fileSize,
    });
    return res.send({
      success: `max file size has been updated to ${fileSize} MB`,
    });
  }
  return res.status(400).send({
    error: "error in update max file size please enter valid number",
  });
};

exports.createFAQ = async (req, res) => {
  try {
    const createFAQ = await FAQ.createFAQ(req.body);
    if (createFAQ.id) {
      return res.send({
        success: "ok",
      });
    }
    return res.status(400).send({
      error: "error in creating new FAQ",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in creating new FAQ",
    });
  }
};

exports.updateFAQ = async (req, res) => {
  try {
    const updatedFAQ = await FAQ.updateFAQs(req.body);
    return res.send(updatedFAQ);
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in deleting new FAQ",
    });
  }
};

exports.deleteFAQ = async (req, res) => {
  try {
    const deletedFAQ = await FAQ.deleteFAQ(req.params.id);
    return res.send(deletedFAQ);
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in deleting new FAQ",
    });
  }
};

exports.findFAQs = async (req, res) => {
  try {
    const findFAQs = await FAQ.findFAQs();
    return res.send(findFAQs);
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in finding FAQ",
    });
  }
};

exports.createWebsiteSettings = async (req, res) => {
  try {
    const createWebsiteSettings = await websiteSettings.createWebsiteSettings({
      name: req.body.name,
      email: req.body.email,
      description: req.body.description,
      icon: req.files["icon"]
        ? `/website/${req.user.id}/${req.files["icon"][0].filename}`
        : `/assets/img/default.png`,
      backgroundImage: req.files["background_image"]
        ? `/website/${req.user.id}/${req.files["background_image"][0].filename}`
        : `/assets/img/default.png`,
      control_maximum_cache_messages: req.body.control_maximum_cache_messages,
      keywords: req.body.keywords,

      articlesDescription: req.body.articlesDescription,
      articlesMetaDescription: req.body.articlesMetaDescription,
      articlesTitle: req.body.articlesTitle,

      chatDescription: req.body.chatDescription,
      chatMetaDescription: req.body.chatMetaDescription,

      loginDescription: req.body.loginDescription,
      loginMetaDescription: req.body.loginMetaDescription,
      loginTitle: req.body.loginTitle,

      guestLoginDescription: req.body.guestLoginDescription,
      guestLoginMetaDescription: req.body.guestLoginMetaDescription,
      guestLoginTitle: req.body.guestLoginTitle,

      signUpDescription: req.body.signUpDescription,
      signUpMetaDescription: req.body.signUpMetaDescription,
      signUpTitle: req.body.signUpTitle,

      site_name: req.body.site_name,
      websiteURL: req.body.websiteURL,
      metaDescription: req.body.metaDescription,

      twitter: req.body.twitter,
    });
    if (createWebsiteSettings.id) {
      return res.send({
        success: "ok",
      });
    }
    return res.status(400).send({
      error: "error in creating new website settings",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in creating new website settings",
    });
  }
};

exports.updateWebsiteSettings = async (req, res) => {
  try {
    const findWebsiteSettings = await websiteSettings.findWebsiteSettings();
    const updateWebsiteSettings = await websiteSettings.updateWebsiteSettings({
      id: findWebsiteSettings[0].id,
      name: req.body.name ? req.body.name : findWebsiteSettings[0].name,
      email: req.body.email ? req.body.email : findWebsiteSettings[0].email,
      description: req.body.description
        ? req.body.description
        : findWebsiteSettings[0].description,
      icon: req.files["icon"]
        ? `/website/${req.user.id}/${req.files["icon"][0].filename}`
        : findWebsiteSettings[0].icon,
      backgroundImage: req.files["background_image"]
        ? `/website/${req.user.id}/${req.files["background_image"][0].filename}`
        : findWebsiteSettings[0].backgroundImage,
      control_maximum_cache_messages: req.body.control_maximum_cache_messages
        ? req.body.control_maximum_cache_messages
        : findWebsiteSettings[0].control_maximum_cache_messages,
      keywords: req.body.keywords
        ? req.body.keywords
        : findWebsiteSettings[0].keywords,

      articlesDescription: req.body.articlesDescription
        ? req.body.articlesDescription
        : findWebsiteSettings[0].articlesDescription,
      articlesMetaDescription: req.body.articlesMetaDescription
        ? req.body.articlesMetaDescription
        : findWebsiteSettings[0].articlesMetaDescription,
      articlesTitle: req.body.articlesTitle
        ? req.body.articlesTitle
        : findWebsiteSettings[0].articlesTitle,

      chatDescription: req.body.chatDescription
        ? req.body.chatDescription
        : findWebsiteSettings[0].chatDescription,
      chatMetaDescription: req.body.chatMetaDescription
        ? req.body.chatMetaDescription
        : findWebsiteSettings[0].chatMetaDescription,

      loginDescription: req.body.loginDescription
        ? req.body.loginDescription
        : findWebsiteSettings[0].loginDescription,
      loginMetaDescription: req.body.loginMetaDescription
        ? req.body.loginMetaDescription
        : findWebsiteSettings[0].loginMetaDescription,
      loginTitle: req.body.loginTitle
        ? req.body.loginTitle
        : findWebsiteSettings[0].loginTitle,

      guestLoginDescription: req.body.guestLoginDescription
        ? req.body.guestLoginDescription
        : findWebsiteSettings[0].guestLoginDescription,
      guestLoginMetaDescription: req.body.guestLoginMetaDescription
        ? req.body.guestLoginMetaDescription
        : findWebsiteSettings[0].guestLoginMetaDescription,
      guestLoginTitle: req.body.guestLoginTitle
        ? req.body.guestLoginTitle
        : findWebsiteSettings[0].guestLoginTitle,

      signUpDescription: req.body.signUpDescription
        ? req.body.signUpDescription
        : findWebsiteSettings[0].signUpDescription,
      signUpMetaDescription: req.body.signUpMetaDescription
        ? req.body.signUpMetaDescription
        : findWebsiteSettings[0].signUpMetaDescription,
      signUpTitle: req.body.signUpTitle
        ? req.body.signUpTitle
        : findWebsiteSettings[0].signUpTitle,

      site_name: req.body.site_name
        ? req.body.site_name
        : findWebsiteSettings[0].site_name,
      websiteURL: req.body.websiteURL
        ? req.body.websiteURL
        : findWebsiteSettings[0].websiteURL,
      metaDescription: req.body.metaDescription
        ? req.body.metaDescription
        : findWebsiteSettings[0].metaDescription,

      partnerTitle: req.body.partnerTitle
        ? req.body.partnerTitle
        : findWebsiteSettings[0].site_name,
      partnerDescription: req.body.partnerDescription
        ? req.body.partnerDescription
        : findWebsiteSettings[0].partnerDescription,
      partnerMetaDescription: req.body.partnerMetaDescription
        ? req.body.partnerMetaDescription
        : findWebsiteSettings[0].partnerMetaDescription,

      twitter: req.body.twitter
        ? req.body.twitter
        : findWebsiteSettings[0].twitter,
    });
    if (updateWebsiteSettings.id) {
      return res.send(updateWebsiteSettings);
    }
    return res.status(400).send({
      error: "error in updating website settings",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in updating website settings",
    });
  }
};

exports.findWebsiteSettings = async (req, res) => {
  try {
    const findWebsiteSettings = await websiteSettings.findWebsiteSettings();
    return res.send(findWebsiteSettings[0]);
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in getting website settings",
    });
  }
};

exports.createArticle = async (req, res) => {
  try {
    let icon = `/assets/img/icon.webp`;
    if (req.file) {
      icon = `/articles/icons/${req.user.id}/${req.file.filename}`;
    }
    console.log(req.file);
    const createdArticle = await articles.createArticle({
      ...req.body,
      icon: icon,
    });
    return res.send(createdArticle);
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in creating article",
    });
  }
};

exports.updateArticle = async (req, res) => {
  try {
    const findArticle = await articles.findArticleById(req.params.id);
    console.log(req.body);
    let icon = findArticle.icon;
    if (req.file) {
      icon = `/articles/icons/${req.user.id}/${req.file.filename}`;
    }
    const updatedArticle = await articles.updateArticle(req.params.id, {
      description: req.body.description || findArticle.description,
      text: req.body.text || findArticle.text,
      sling: req.body.sling || findArticle.sling,
      metaDescription: req.body.metaDescription || findArticle.metaDescription,
      title: req.body.title || findArticle.title,
      tags: req.body.tags || findArticle.tags,
      icon: icon,
    });
    if (updatedArticle) {
      return res.send(updatedArticle);
    }
    return res.status(400).send({
      error: "error in updating article",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in updating article",
    });
  }
};

exports.findArticles = async (req, res) => {
  try {
    let skip = req.query.skip;
    let limit = req.query.limit;
    // const limitAndSkipValues = limitAndSkipValidation.limitAndSkipValues(
    //   limit,
    //   skip
    // );
    // skip = limitAndSkipValues.skip;
    // limit = limitAndSkipValues.limit;
    const foundedArticle = await articles.findArticles(limit, skip);
    const countAllArticles = await articles.countAllArticles();
    if (foundedArticle && foundedArticle.length > 0) {
      return res.send({
        total: countAllArticles,
        articles: foundedArticle,
      });
    }
    return res.status(404).send({
      error: "Not Found",
    });
  } catch (err) {
    console.error(err);
    return res.status(404).send({
      error: "Not Found",
    });
  }
};

exports.findArticle = async (req, res) => {
  try {
    const foundedArticle = await articles.findArticle(req.params.sling);
    if (!foundedArticle) {
      return res.status(404).send({
        error: "Not Found",
      });
    }
    const foundedSuggestedArticles = await articles.findSuggestedArticles(
      foundedArticle.id
    );
    if (foundedArticle) {
      return res.send({
        article: foundedArticle,
        suggestedArticles: foundedSuggestedArticles,
      });
    }
    return res.status(400).send({
      error: "error in getting article",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in getting article",
    });
  }
};

exports.deleteArticle = async (req, res) => {
  try {
    const deletedArticle = await articles.deleteArticle(req.params.id);
    if (deletedArticle) {
      if (!deletedArticle.icon.includes("assets/img/icon.webp")) {
        const imagePath = path.join(
          __dirname,
          `../../../uploads/${deletedArticle.icon}`
        );
        await fsPromises.unlink(imagePath);
        return res.send(deletedArticle);
      }
    }
    return res.status(400).send({
      error: "error in deleting article",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in deleting article",
    });
  }
};

exports.generateSitemap = async (req, res) => {
  try {
    const findAllSlingArticles = await articles.findAllSlingArticles();
    const findAllSlingRooms = await rooms.findAllSlingRooms();
    if (findAllSlingArticles && findAllSlingRooms) {
      // return res.send(findAllSlingArticles);
      // Create a stream to write to
      const stream = new SitemapStream({
        hostname: "https://xn--ogbb9b5b.com",
      });
      const links = [
        { url: "/", changefreq: "monthly", priority: 0.7 },
        { url: "/chat", changefreq: "monthly", priority: 0.7 },
        { url: "/auth/guest-login", changefreq: "monthly", priority: 0.7 },
        { url: "/auth/login", changefreq: "monthly", priority: 0.7 },
        { url: "/auth/signup", changefreq: "monthly", priority: 0.7 },
        { url: "/articles", changefreq: "weekly", priority: 0.9 },
      ];
      console.log();
      findAllSlingRooms.forEach((slingRoom) =>
        links.push({
          url: `/chat/${slingRoom.sling}`,
          changefreq: "daily",
          priority: 0.8,
        })
      );
      findAllSlingArticles.forEach((SlingArticles) =>
        links.push({
          url: `/article/${SlingArticles.sling}`,
          changefreq: "monthly",
          priority: 0.5,
        })
      );

      // Return a promise that resolves with your XML string
      const data = await streamToPromise(Readable.from(links).pipe(stream));
      const sitemapXML = data.toString();
      fs.writeFileSync(
        path.join(__dirname, `../../../public/assets/sitemap/sitemap.xml`),
        sitemapXML
      );
      return res.status(200).send({
        success: "ok",
      });
    }
    return res.status(400).send({
      error: "error in generating sitemap",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in generating sitemap",
    });
  }
};

exports.createPartner = async (req, res) => {
  try {
    let icon = `/assets/img/icon.webp`;
    if (req.file) {
      icon = `/partners/icons/${req.user.id}/${req.file.filename}`;
    }
    console.log(icon);
    const createdPartner = await partners.createPartner({
      ...req.body,
      icon: icon,
    });
    return res.send(createdPartner);
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in creating partner",
    });
  }
};

exports.updatePartner = async (req, res) => {
  try {
    const findPartner = await partners.findPartnerById(req.params.id);
    console.log(req.body);
    let icon = findPartner.icon;
    if (req.file) {
      icon = `/partners/icons/${req.user.id}/${req.file.filename}`;
    }
    const updatedPartner = await partners.updatePartner(req.params.id, {
      description: req.body.description || findPartner.description,
      link: req.body.link || findPartner.link,
      title: req.body.title || findPartner.title,
      icon: icon,
    });
    if (updatedPartner) {
      return res.send(updatedPartner);
    }
    return res.status(400).send({
      error: "error in updating partners",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in updating partners",
    });
  }
};

exports.findPartners = async (req, res) => {
  try {
    let skip = req.query.skip;
    let limit = req.query.limit;
    const foundedPartner = await partners.findPartners(limit, skip);
    const countAllPartners = await partners.countAllPartners();
    if (foundedPartner && foundedPartner.length > 0) {
      return res.send({
        total: countAllPartners,
        partners: foundedPartner,
      });
    }
    return res.status(404).send({
      error: "Not Found",
    });
  } catch (err) {
    console.error(err);
    return res.status(404).send({
      error: "Not Found",
    });
  }
};

exports.deletePartner = async (req, res) => {
  try {
    const deletedPartner = await partners.deletePartner(req.params.id);
    if (deletedPartner) {
      const imagePath = path.join(
        __dirname,
        `../../../uploads/${deletedPartner.icon}`
      );
      await fsPromises.unlink(imagePath);
      return res.send(deletedPartner);
    }
    return res.status(400).send({
      error: "error in deleting article",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error in deleting article",
    });
  }
};

exports.contactUs = async (req, res) => {
  console.log(req.body);
  try {
    await contactUs.createContactUs(req.body);
    return res.send({
      message: "ok",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error sending contact",
    });
  }
};

exports.contactUsAuthenticated = async (req, res) => {
  try {
    await contactUs.createContactUs({
      user: req.user._id,
      email: req.user.email,
      message: req.body.message,
    });
    return res.send({
      message: "ok",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error sending contact",
    });
  }
};

exports.getAllInquiriesFromContactUs = async (req, res) => {
  try {
    const findContactUs = await contactUs.findContactUs(20, 0);
    console.log("findContactUs", findContactUs);
    return res.send(findContactUs);
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error sending contact inquiries",
    });
  }
};

exports.deleteContactUs = async (req, res) => {
  try {
    const deletedContactUs = await contactUs.deleteContactUs(req.params.id);
    if (deletedContactUs) {
      return res.send(deletedContactUs);
    }
    return res.status(404).send({
      error: "Contact inquiry not found",
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "error deleting contact inquiry",
    });
  }
};

// exports.sitemap = async (req, res) => {
//   res.sendFile(
//     path.join(__dirname, "../../../public/assets/sitemap/sitemap.xml")
//   );
// };

exports.terms = async (req, res) => {
  res.render("home/terms");
};

exports.privacyPolicy = async (req, res) => {
  res.render("home/policy");
};

exports.about = async (req, res) => {
  res.render("home/about");
};

exports.features = async (req, res) => {
  res.render("home/features");
};

exports.support = async (req, res) => {
  res.render("home/support");
};

// App Version Management
exports.getAppVersion = async (req, res) => {
  try {
    const versionData = await appVersion.getAppVersion();
    return res.send(versionData);
  } catch (err) {
    console.error(err);
    return res.status(500).send({
      error: "Error getting app version information",
    });
  }
};

exports.updateAppVersion = async (req, res) => {
  try {
    const {
      minimumVersion,
      currentVersion,
      forceUpdate,
      updateMessage,
      downloadUrl,
    } = req.body;

    if (!minimumVersion || !currentVersion) {
      return res.status(400).send({
        error: "minimumVersion and currentVersion are required",
      });
    }

    const updatedVersion = await appVersion.updateAppVersion({
      minimumVersion,
      currentVersion,
      forceUpdate,
      updateMessage,
      downloadUrl,
    });

    return res.send({
      success: "App version requirements updated successfully",
      data: updatedVersion,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).send({
      error: "Error updating app version requirements",
    });
  }
};

exports.checkAppVersionUpdate = async (req, res) => {
  try {
    const clientVersion = req.params.version;

    if (!clientVersion) {
      return res.status(400).send({
        error: "Version parameter is required",
      });
    }

    const versionData = await appVersion.getAppVersion();

    // Simple version comparison (you might want to use a proper semver library)
    const needsUpdate =
      compareVersions(clientVersion, versionData.minimumVersion) < 0;
    const hasNewerVersion =
      compareVersions(clientVersion, versionData.currentVersion) < 0;

    return res.send({
      needsUpdate,
      forceUpdate: needsUpdate && versionData.forceUpdate,
      hasNewerVersion,
      currentVersion: versionData.currentVersion,
      minimumVersion: versionData.minimumVersion,
      updateMessage: versionData.updateMessage,
      downloadUrl: versionData.downloadUrl,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).send({
      error: "Error checking app version",
    });
  }
};

// Helper function to compare versions (basic implementation)
function compareVersions(version1, version2) {
  const v1parts = version1.split(".").map(Number);
  const v2parts = version2.split(".").map(Number);

  const maxLength = Math.max(v1parts.length, v2parts.length);

  for (let i = 0; i < maxLength; i++) {
    const v1part = v1parts[i] || 0;
    const v2part = v2parts[i] || 0;

    if (v1part < v2part) return -1;
    if (v1part > v2part) return 1;
  }

  return 0;
}

// Force logout all connected users (super admin only)
exports.forceLogoutAll = async (req, res) => {
  try {
    const io = getIO();

    // Emit to all connected sockets to clear cookies and logout
    io.emit("forceLogout", {
      message: "You have been logged out please login again",
      clearCookies: true,
    });

    // Update all users to offline in database
    await users.setAllUsersOffline();

    return res.send({
      success: true,
      message: "Force logout sent to all connected users",
    });
  } catch (err) {
    console.error("Force logout failed:", err);
    return res.status(500).send({
      error: "Failed to force logout users",
      details: err.message,
    });
  }
};
