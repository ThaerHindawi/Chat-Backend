const mongoose = require("mongoose");
require("dotenv").config();

// Database connection
const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/Chatting";

// Import models
const WebsiteSettingsModel = require("../models/WebsiteSettings.model");
const WebsiteInfoModel = require("../models/WebsiteInfo.model");

async function migrate() {
  console.log("Starting WebsiteInfo migration...");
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

    console.log("Found WebsiteSettings document. Migrating website info data...\n");

    // Map the fields from WebsiteSettings to WebsiteInfo
    const websiteInfoData = {
      name: websiteSettings.name || "",
      email: websiteSettings.email || "",
      description: websiteSettings.description || "",
      metaDescription: websiteSettings.metaDescription || "",
      site_name: websiteSettings.site_name || "",
      websiteURL: websiteSettings.websiteURL || "",
      icon: websiteSettings.icon || "/assets/img/default.webp",
      backgroundImage: websiteSettings.backgroundImage || "/assets/img/default.webp",
      control_maximum_cache_messages: websiteSettings.control_maximum_cache_messages || 1,
      twitter: websiteSettings.twitter || "",
      keywords: websiteSettings.keywords || [],
    };

    // Use upsert to create or update
    await WebsiteInfoModel.findOneAndUpdate(
      {},
      websiteInfoData,
      { upsert: true, new: true }
    );

    console.log("✓ WebsiteInfo: migrated");
    console.log("\nMigrated fields:");
    console.log(`  - name: ${websiteInfoData.name}`);
    console.log(`  - email: ${websiteInfoData.email}`);
    console.log(`  - description: ${websiteInfoData.description.substring(0, 50)}...`);
    console.log(`  - metaDescription: ${websiteInfoData.metaDescription.substring(0, 50)}...`);
    console.log(`  - site_name: ${websiteInfoData.site_name}`);
    console.log(`  - websiteURL: ${websiteInfoData.websiteURL}`);
    console.log(`  - icon: ${websiteInfoData.icon}`);
    console.log(`  - backgroundImage: ${websiteInfoData.backgroundImage}`);
    console.log(`  - control_maximum_cache_messages: ${websiteInfoData.control_maximum_cache_messages}`);
    console.log(`  - twitter: ${websiteInfoData.twitter}`);
    console.log(`  - keywords: [${websiteInfoData.keywords.length} items]`);

    console.log("\nMigration completed successfully!");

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
