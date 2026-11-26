/**
 * One-time migration script: Grandfather existing users as email-verified.
 *
 * Usage:
 *   node scripts/migrate-email-verified.js
 *
 * What it does:
 *   1. Sets emailVerified: true for all existing users with an email (USER, ADMIN, SUPER_ADMIN)
 *   2. Sets emailVerified: false for guests (no email to verify)
 */

const mongoose = require("mongoose");
require("dotenv").config();

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/Chatting";
const UserModel = require("../src/models/User.model");

async function migrate() {
  console.log("Starting emailVerified migration...");
  console.log("Connecting to database:", uri);

  try {
    await mongoose.connect(uri);
    console.log("Connected to MongoDB");

    // Set emailVerified: true for all users with an email
    const withEmail = await UserModel.updateMany(
      { email: { $exists: true, $ne: null } },
      { $set: { emailVerified: true } }
    );
    console.log(`Set emailVerified: true for ${withEmail.modifiedCount} users with email`);

    // Set emailVerified: false for guests (no email)
    const guests = await UserModel.updateMany(
      { $or: [{ email: { $exists: false } }, { email: null }] },
      { $set: { emailVerified: false } }
    );
    console.log(`Set emailVerified: false for ${guests.modifiedCount} guests`);

    console.log("Migration complete!");
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

migrate();
