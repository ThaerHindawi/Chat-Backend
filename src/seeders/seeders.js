const fs = require("fs");
const path = require("path");
const User = require("../services/User.service");
const MaxFileSize = require("../services/MaxFileSize.service");
const OTPEmailInfo = require("../services/OTPEmailInfo.service");
const WebsiteSettings = require("../services/WebsiteSettings.service");
const PageSEOService = require("../services/PageSEO.service");
const WebsiteInfoService = require("../services/WebsiteInfo.service");

const users = new User();
const maxFileSize = new MaxFileSize();
const oTPEmailInfo = new OTPEmailInfo();
const websiteSettings = new WebsiteSettings();
const pageSEOService = new PageSEOService();
const websiteInfoService = new WebsiteInfoService();

const PAGE_TYPES = ["login", "guest-login", "sign-up", "chat", "articles", "partner", "confessions"];

// seeder for creating super admin (owner of the project)
// this seeder will be created first when the application run
// super admin have the highest permissions and authorization
exports.createSuperAdmin = async () => {
  // these are default values that can be changed later
  const password = "12345678123";
  // hash password before creating super admin
  const encryptedPassword = await users.cryptPassword(password);
  const email = "superadmin@gmail.com";
  try {
    // find super admin email if exist
    const superAdmin = await users.findUserByEmail(email);
    // check if super admin email is exist
    if (!superAdmin) {
      // if not exist create new super admin else do nothing
      await users.createUser({
        username: "super_admin",
        email: email,
        gender: "Male",
        password: encryptedPassword,
        birthday: new Date("5/10/1980"),
        country: "Jordan",
        role: "SUPER_ADMIN",
        emailVerified: true,
      });
    }
  } catch (err) {
    console.error(err);
  }
};

exports.createMaxFileSize = async () => {
  const documentSize = await maxFileSize.findMaxFileSize();
  if (!documentSize) {
    await maxFileSize.createMaxFileSize({});
  } else if (documentSize.length < 1) {
    await maxFileSize.createMaxFileSize({});
  }
};

exports.createOTPEmailInfo = async () => {
  const createdOTPEmailInfo = await oTPEmailInfo.findOTPInfo();
  if (!createdOTPEmailInfo) {
    await await oTPEmailInfo.createOTPInfo({
      email: "camille45@ethereal.email",
      password: "JDD6Gn12q6gvcGBBnX",
    });
  } else if (createdOTPEmailInfo.length < 1) {
    await oTPEmailInfo.createOTPInfo({
      email: "camille45@ethereal.email",
      password: "JDD6Gn12q6gvcGBBnX",
    });
  }
};

exports.createWebsiteSettings = async () => {
  const createWebsiteSettings = await websiteSettings.findWebsiteSettings();
  if (!createWebsiteSettings) {
    await await websiteSettings.createWebsiteSettings({
      name: "chatting",
      email: "chatting@example.com",
      description:
        "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum.",
      control_maximum_cache_messages: 20,
    });
  } else if (createWebsiteSettings.length < 1) {
    await await websiteSettings.createWebsiteSettings({
      name: "chatting",
      email: "chatting@example.com",
      description:
        "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum.",
      control_maximum_cache_messages: 20,
    });
  }
};

exports.createPageSEO = async () => {
  try {
    for (const pageType of PAGE_TYPES) {
      const existing = await pageSEOService.findByPageType(pageType);
      if (!existing) {
        await pageSEOService.createPageSEO({
          pageType,
          title: "",
          description: "",
          metaDescription: "",
        });
      }
    }
  } catch (err) {
    console.error("Error creating PageSEO seeders:", err);
  }
};

exports.createWebsiteInfo = async () => {
  try {
    const existing = await websiteInfoService.find();
    if (!existing) {
      await websiteInfoService.create({
        name: "chatting",
        email: "chatting@example.com",
        description:
          "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
        metaDescription: "",
        site_name: "",
        websiteURL: "",
        icon: "/assets/img/default.webp",
        backgroundImage: "/assets/img/default.webp",
        control_maximum_cache_messages: 20,
        twitter: "",
        keywords: [],
      });
    }
  } catch (err) {
    console.error("Error creating WebsiteInfo seeder:", err);
  }
};
