const ChatRoomModel = require("../models/ChatRoom.model");

module.exports = class ChatRoom {
  constructor() {}

  // create chat room
  createChatRoom(messageInfo) {
    const result = ChatRoomModel.create(messageInfo);
    return result;
  }

  // find all chat room by roomId
  findAllChatRoomByRoomId(roomId, limit, skip) {
    const result = ChatRoomModel.find({
      roomId: roomId,
    })
      .limit(limit)
      .skip(skip)
      .populate("sender", { password: 0 });
    return result;
  }

  // find all chat room by roomId for API
  // we use here limit and skip for pagination and we sort it descending
  async findAllChatRoomByRoomIdForAPI(roomId, limit, skip = 0) {
    const result = await ChatRoomModel.find(
      {
        roomId: roomId,
      },
      {
        updatedAt: 0,
        status: 0,
        __v: 0,
      }
    )
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip)
      .populate("sender", { username: 1, icon: 1, role: 1 })
      .populate("reply");
    return result;
  }

  findMessagesByUserId(userId) {
    const result = ChatRoomModel.find({ sender: userId });
    return result;
  }

  findMessageById(messageId) {
    const result = ChatRoomModel.findOne({ _id: messageId });
    return result;
  }

  removeMessage(messageId) {
    const result = ChatRoomModel.findOneAndDelete({ _id: messageId });
    return result;
  }

  findMessagesByRoomId(roomId, amount) {
    try {
      // Step 1: Find the first `amount` messages sorted by createdAt or _id (depending on your schema)
      const messages = ChatRoomModel.find({ roomId })
        .sort({ _id: 1 }) // Adjust sorting field if needed
        .limit(amount)
        .select("_id"); // Only fetch the _id field for deletion

      // Step 2: Extract the IDs of the messages to delete
      // const idsToDelete = messagesToDelete.map(msg => msg._id);

      return messages;
    } catch (error) {
      console.error("Error retrieving messages:", error);
      throw error;
    }
  }

  removeMessagesByUserId(userId) {
    const result = ChatRoomModel.deleteMany({ sender: userId });
    return result;
  }

  // find media (images and videos) by roomId
  findMediaByRoomId(roomId, limit = 50, skip = 0) {
    const result = ChatRoomModel.find(
      {
        roomId: roomId,
        attachmentType: { $in: ["image", "video"] },
      },
      {
        updatedAt: 0,
        status: 0,
        __v: 0,
        text: 0,
      }
    )
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip)
      .populate("sender", { username: 1, icon: 1 });
    return result;
  }

  // count media by roomId
  countMediaByRoomId(roomId) {
    return ChatRoomModel.countDocuments({
      roomId: roomId,
      attachmentType: { $in: ["image", "video"] },
    });
  }

  // find all messages with media (attachmentType exists and body exists)
  findAllMediaMessages() {
    return ChatRoomModel.find({
      attachmentType: { $exists: true, $ne: null },
      body: { $exists: true, $ne: null, $ne: "" },
    });
  }

  // count all media messages
  countAllMediaMessages() {
    return ChatRoomModel.countDocuments({
      attachmentType: { $exists: true, $ne: null },
      body: { $exists: true, $ne: null, $ne: "" },
    });
  }

  // delete message by id
  deleteMessageById(messageId) {
    return ChatRoomModel.findByIdAndDelete(messageId);
  }
};
