/**
 * One-time migration script: Move embedded contactList data from User documents
 * to the new Contact collection.
 *
 * Usage:
 *   node scripts/migrate-contacts.js
 *
 * What it does:
 *   1. For each User with contactList entries, creates Contact documents
 *   2. If a contact has a last_message, looks up its createdAt to set lastMessageAt
 *   3. After migration, unsets contactList from all User documents
 */

const mongoose = require("mongoose");
require("dotenv").config();

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/Chatting";

// Import models
const UserModel = require("../src/models/User.model");
const ContactModel = require("../src/models/Contact.model");
const DirectChatModel = require("../src/models/DirectChat.model");

async function migrate() {
  console.log("Starting contactList migration...");
  console.log("Connecting to database:", uri);

  try {
    await mongoose.connect(uri);
    console.log("Connected to MongoDB");

    // We need to query the raw collection since contactList was removed from the schema
    const usersCollection = mongoose.connection.db.collection("users");

    const usersWithContacts = await usersCollection
      .find({ contactList: { $exists: true, $ne: [] } })
      .toArray();

    console.log(`Found ${usersWithContacts.length} users with contactList entries`);

    let created = 0;
    let skipped = 0;
    let errors = 0;

    for (const user of usersWithContacts) {
      if (!user.contactList || user.contactList.length === 0) continue;

      for (const entry of user.contactList) {
        try {
          const contactData = {
            owner: user._id,
            user: entry.user,
            unread_messages: entry.unread_messages || 0,
            last_message: entry.last_message || null,
            lastMessageAt: null,
          };

          // If there's a last_message, look up its createdAt
          if (entry.last_message) {
            const msg = await DirectChatModel.findById(entry.last_message)
              .select({ createdAt: 1 })
              .lean();
            if (msg && msg.createdAt) {
              contactData.lastMessageAt = msg.createdAt;
            }
          }

          await ContactModel.updateOne(
            { owner: user._id, user: entry.user },
            { $setOnInsert: contactData },
            { upsert: true }
          );
          created++;
        } catch (err) {
          if (err.code === 11000) {
            // Duplicate — already migrated
            skipped++;
          } else {
            errors++;
            console.error(
              `Error migrating contact for user ${user._id} -> ${entry.user}:`,
              err.message
            );
          }
        }
      }
    }

    console.log(`\nMigration results:`);
    console.log(`  Created/upserted: ${created}`);
    console.log(`  Skipped (duplicate): ${skipped}`);
    console.log(`  Errors: ${errors}`);

    // Unset contactList from all User documents
    console.log("\nRemoving contactList field from User documents...");
    const unsetResult = await usersCollection.updateMany(
      {},
      { $unset: { contactList: "" } }
    );
    console.log(`  Modified ${unsetResult.modifiedCount} user documents`);

    console.log("\nMigration complete!");
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

migrate();
