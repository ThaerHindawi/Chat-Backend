const ContactModel = require("../models/Contact.model");

module.exports = class Contact {
  constructor() {}

  async addToContactList(userId, contactId) {
    const sender = await ContactModel.updateOne(
      { owner: userId, user: contactId },
      { $setOnInsert: { owner: userId, user: contactId } },
      { upsert: true }
    );
    const receiver = await ContactModel.updateOne(
      { owner: contactId, user: userId },
      { $setOnInsert: { owner: contactId, user: userId } },
      { upsert: true }
    );
    return {
      senderInfo: sender.upsertedCount > 0 ? true : null,
      receiverInfo: receiver.upsertedCount > 0 ? true : null,
    };
  }

  async removeContact(ownerId, userId) {
    return ContactModel.deleteOne({ owner: ownerId, user: userId });
  }

  async removeContactBothSides(userA, userB) {
    return ContactModel.deleteMany({
      $or: [
        { owner: userA, user: userB },
        { owner: userB, user: userA },
      ],
    });
  }

  async addUnreadMessage(contactId, userId, messageId) {
    return ContactModel.findOneAndUpdate(
      { owner: contactId, user: userId },
      {
        $inc: { unread_messages: 1 },
        $set: { last_message: messageId, lastMessageAt: new Date() },
      }
    );
  }

  async addLastMessage(contactId, userId, messageId) {
    return ContactModel.findOneAndUpdate(
      { owner: contactId, user: userId },
      { $set: { last_message: messageId, lastMessageAt: new Date() } }
    );
  }

  async updateLastMessageAfterDeletion(senderId, receiverId, newMessageId, messageCreatedAt) {
    const update = newMessageId
      ? { $set: { last_message: newMessageId, lastMessageAt: messageCreatedAt || null } }
      : { $set: { last_message: null, lastMessageAt: null } };
    await ContactModel.findOneAndUpdate(
      { owner: senderId, user: receiverId },
      update
    );
    await ContactModel.findOneAndUpdate(
      { owner: receiverId, user: senderId },
      update
    );
  }

  async setUnreadMessage(userId, contactId, count) {
    return ContactModel.findOneAndUpdate(
      { owner: userId, user: contactId },
      { $set: { unread_messages: count } }
    );
  }

  async findContactListSorted(userId, limit, skip) {
    return ContactModel.find({ owner: userId })
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", {
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
      })
      .populate("last_message");
  }

  async findContactList(userId) {
    return ContactModel.find({ owner: userId })
      .populate("user", {
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
      })
      .populate("last_message");
  }

  async countContactList(userId) {
    return ContactModel.countDocuments({ owner: userId });
  }

  async findContactsByOwner(userId) {
    return ContactModel.find({ owner: userId }, { user: 1 });
  }

  async clearConversation(userA, userB) {
    return ContactModel.updateMany(
      {
        $or: [
          { owner: userA, user: userB },
          { owner: userB, user: userA },
        ],
      },
      { $set: { last_message: null, lastMessageAt: null, unread_messages: 0 } }
    );
  }

  async deleteAllForUser(userId) {
    return ContactModel.deleteMany({
      $or: [{ owner: userId }, { user: userId }],
    });
  }
};
