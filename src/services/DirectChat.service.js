const DirectChatModel = require("../models/DirectChat.model");
module.exports = class DirectChat {
  constructor() {}

  // create direct chat
  createDirectChat(messageInfo) {
    const result = DirectChatModel.create(messageInfo);
    return result;
  }

  // find all direct chat by privateId
  findAllDirectChatByPrivateId(privateId, limit, skip) {
    const result = DirectChatModel.find({
      senderId_receiverId: privateId,
    })
      .limit(limit)
      .skip(skip)
      .populate("sender", { password: 0 })
      .populate("receiver", { password: 0 });
    return result;
  }

  // find all direct chat by privateId
  findAllDirectChatByPrivateIdAPI(senderId, receiverId, limit, skip) {
    const result = DirectChatModel.find(
      {
        $or: [
          {
            sender: senderId,
            receiver: receiverId,
          },
          {
            sender: receiverId,
            receiver: senderId,
          },
        ],
      },
      {
        deletedAt: 0,
        updatedAt: 0,
        status: 0,
      }
    )
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip)
      .populate("sender", { password: 0 })
      .populate("receiver", { password: 0 })
      .populate("reply");
    return result;
  }

  findMessageById(messageId) {
    const result = DirectChatModel.findOne({ _id: messageId });
    return result;
  }

  // Delete direct message
  removeMessage(messageId) {
    const result = DirectChatModel.findOneAndDelete({
      _id: messageId,
    });
    return result;
  }

  findLatestMessageBetweenUsers(userA, userB) {
    return DirectChatModel.findOne({
      $or: [
        { sender: userA, receiver: userB },
        { sender: userB, receiver: userA },
      ],
    })
      .sort({ _id: -1 })
      .select({ _id: 1, createdAt: 1 });
  }

  // Delete all direct user messages
  findAllDirectUserMessages(userId) {
    const result = DirectChatModel.find({
      $or: [
        {
          sender: userId,
        },
        {
          receiver: userId,
        },
      ],
    });
    return result;
  }

  // Delete all direct user messages
  deleteAllDirectUserMessages(userId) {
    const result = DirectChatModel.deleteMany({
      $or: [
        {
          sender: userId,
        },
        {
          receiver: userId,
        },
      ],
    });
    return result;
  }

  // find all messages with media (attachmentType exists and body exists)
  findAllMediaMessages() {
    return DirectChatModel.find({
      attachmentType: { $exists: true, $ne: null },
      body: { $exists: true, $ne: null, $ne: "" },
    });
  }

  // count all media messages
  countAllMediaMessages() {
    return DirectChatModel.countDocuments({
      attachmentType: { $exists: true, $ne: null },
      body: { $exists: true, $ne: null, $ne: "" },
    });
  }

  // find all messages between two users (lean, only _id and body for cleanup)
  findAllMessagesBetweenUsers(userA, userB) {
    return DirectChatModel.find({
      $or: [
        { sender: userA, receiver: userB },
        { sender: userB, receiver: userA },
      ],
    })
      .select({ _id: 1, body: 1 })
      .lean();
  }

  // delete all messages between two users
  deleteAllMessagesBetweenUsers(userA, userB) {
    return DirectChatModel.deleteMany({
      $or: [
        { sender: userA, receiver: userB },
        { sender: userB, receiver: userA },
      ],
    });
  }

  // delete message by id
  deleteMessageById(messageId) {
    return DirectChatModel.findByIdAndDelete(messageId);
  }
};
