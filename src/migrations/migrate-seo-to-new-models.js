const mongoose = require("mongoose");
require("dotenv").config();

// Database connection
const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/Chatting";

// Import models
const WebsiteSettingsModel = require("../models/WebsiteSettings.model");
const PageSEOModel = require("../models/PageSEO.model");

const PAGE_TYPES = [
  {
    pageType: "login",
    titleField: "loginTitle",
    descriptionField: "loginDescription",
    metaDescriptionField: "loginMetaDescription",
  },
  {
    pageType: "guest-login",
    titleField: "guestLoginTitle",
    descriptionField: "guestLoginDescription",
    metaDescriptionField: "guestLoginMetaDescription",
  },
  {
    pageType: "sign-up",
    titleField: "signUpTitle",
    descriptionField: "signUpDescription",
    metaDescriptionField: "signUpMetaDescription",
  },
  {
    pageType: "chat",
    titleField: null, // No title in original WebsiteSettings
    descriptionField: "chatDescription",
    metaDescriptionField: "chatMetaDescription",
  },
  {
    pageType: "articles",
    titleField: "articlesTitle",
    descriptionField: "articlesDescription",
    metaDescriptionField: "articlesMetaDescription",
  },
  {
    pageType: "partner",
    titleField: "partnerTitle",
    descriptionField: "partnerDescription",
    metaDescriptionField: "partnerMetaDescription",
  },
];

async function migrate() {
  console.log("Starting SEO migration...");
  console.log("Connecting to database:", uri);

  try {
    await mongoose.connect(uri);
    console.log("Connected to MongoDB");

    // Fetch existing WebsiteSettings
    const websiteSettings = await WebsiteSettingsModel.findOne({});

    if (!websiteSettings) {
      console.log("No WebsiteSettings found. Nothing to migrate.");
      return;
    }

    console.log("Found WebsiteSettings document. Migrating SEO data...\n");

    const results = [];

    for (const config of PAGE_TYPES) {
      const title = config.titleField ? (websiteSettings[config.titleField] || "") : "";
      const description = websiteSettings[config.descriptionField] || "";
      const metaDescription = websiteSettings[config.metaDescriptionField] || "";

      // Use upsert to create or update
      await PageSEOModel.findOneAndUpdate(
        { pageType: config.pageType },
        {
          pageType: config.pageType,
          title,
          description,
          metaDescription,
        },
        { upsert: true, new: true }
      );
      console.log(`✓ ${config.pageType}: migrated`);
      results.push({ pageType: config.pageType, status: "migrated" });
    }

    console.log("\n=== Migration Summary ===");
    const migrated = results.filter(r => r.status === "migrated").length;
    const skipped = results.filter(r => r.status === "skipped").length;
    console.log(`Migrated: ${migrated}`);
    console.log(`Skipped: ${skipped}`);
    console.log("Migration completed successfully!");

  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("\nDisconnected from MongoDB");
  }
}

// Run migration
migrate();
