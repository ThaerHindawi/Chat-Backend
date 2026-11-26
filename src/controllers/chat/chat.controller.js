const User = require("../../services/User.service");
const Room = require("../../services/Room.service");
const ChatRoom = require("../../services/ChatRoom.service");
const DirectChatMessages = require("../../services/DirectChat.service");
const Report = require("../../services/Report.service");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { getIO } = require("../../utils/sockets.utils");
const R2Service = require("../../services/R2.service");
const MaxFileSize = require("../../services/MaxFileSize.service");
// const B2 = require("backblaze-b2");
const io = getIO();
const WebsiteSettingsService = require("../../services/WebsiteSettings.service");
const limitAndSkipValidation = require("../../utils/limitAndSkipValidation");

const ContactService = require("../../services/Contact.service");
const users = new User();
const contacts = new ContactService();
const rooms = new Room();
const chatRooms = new ChatRoom();
const directChatMessages = new DirectChatMessages();
const r2Service = new R2Service();
const maxFileSizeService = new MaxFileSize();
const websiteSettingsService = new WebsiteSettingsService();
const reports = new Report();

// Helper: delete a file attachment (local legacy + R2)
async function deleteMessageFile(bodyStr) {
  // Local legacy file cleanup
  if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
    const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
    const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
    try {
      await fs.unlink(imagePath);
    } catch (e) {}
  }
  // R2 deletion
  const publicBase = r2Service.publicBaseUrl;
  let r2Key = null;
  if (publicBase && bodyStr.startsWith(publicBase)) {
    r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
  } else if (
    !bodyStr.startsWith("files/") &&
    !bodyStr.startsWith("/files/") &&
    !bodyStr.startsWith("http://") &&
    !bodyStr.startsWith("https://")
  ) {
    r2Key = bodyStr;
  }
  if (r2Key) {
    try {
      await r2Service.deleteObject(r2Key);
    } catch (e) {}
  }
}

exports.uploadFileChat = async (req, res) => {
  // console.log(req.files);
  const loggedUser = req.user;
  // if (!req.files || Object.keys(req.files).length === 0) {
  //   return res.status(400).send("No files were uploaded.");
  // }
  // get upload url
  // const b2 = new B2({
  //   applicationKeyId: "0057f94654692a10000000001", // or accountId: 'accountId'
  //   applicationKey: "K005UWEr9z5InkHPGMFNUg81kb52jvY", // or masterApplicationKey
  // });
  // await b2.authorize({
  //   // ...common arguments (optional)
  // });
  // const getUploadUrl = await b2.getUploadUrl({
  //   bucketId: "c71f99f4d6d5c4d689e20a11",
  // });
  // // console.log(
  // //   "getUploadUrl",
  // //   getUploadUrl.data.uploadUrl,
  // //   getUploadUrl.data.authorizationToken
  // // );
  // // upload file
  // const uploadedFile = await b2.uploadFile({
  //   uploadUrl: getUploadUrl.data.uploadUrl,
  //   uploadAuthToken: getUploadUrl.data.authorizationToken,
  //   fileName: req.files.file.name,
  //   contentLength: req.files.file.size,
  //   mime: req.files.file.mimetype, // optional mime type, will default to 'b2/x-auto' if not provided
  //   data: req.files.file.data, // this is expecting a Buffer, not an encoded string
  //   onUploadProgress: (event) => {
  //     console.log(event);
  //   }, // progress monitoring
  //   // ...common arguments (optional)
  // });
  // console.log(req.files.file.size);
  // console.log(uploadedFile);
  try {
    console.log(req.body);
    if (req.file) {
      const image = req.file.filename;
      console.log(image);
      const mimetype = req.file.mimetype;
      let attachmentType;
      if (mimetype.includes("video")) {
        attachmentType = "video";
      } else if (mimetype.includes("image")) {
        attachmentType = "image";
      } else if (mimetype.includes("audio")) {
        attachmentType = "audio";
      } else if (mimetype.includes("application")) {
        attachmentType = "file";
      }
      const senderId = loggedUser._id;
      const fileName = `/files/${senderId}/${image}`;
      const roomId = req.body.roomId;
      const text = req.body.text;
      const reply = req.body.reply;
      // console.log(roomId);
      let messageInfo = await chatRooms.createChatRoom({
        roomId: roomId,
        body: fileName,
        sender: senderId,
        attachmentType: attachmentType,
        reply: reply ? reply : null,
        text: text || "",
      });

      messageInfo = await messageInfo.populate("sender");

      res.send({
        success: "file uploaded",
      });

      io.to(roomId).emit("newRoomMessage", messageInfo);
    } else {
      return res.status(400).send({
        error: "error in file message",
      });
    }
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error in file message",
    });
  }
};

// Generate a Cloudflare R2 pre-signed URL for room file upload
exports.getRoomUploadUrl = async (req, res) => {
  try {
    const loggedUser = req.user;
    const { fileName, contentType, fileSize } = req.body;

    if (!fileName || !contentType) {
      return res
        .status(400)
        .send({ error: "fileName and contentType are required" });
    }

    // Validate file size against configured maximum
    const fileSizeConfig = await maxFileSizeService.findMaxFileSize();
    if (
      fileSize &&
      fileSizeConfig &&
      Number(fileSize) > Number(fileSizeConfig.maxFileSize)
    ) {
      return res.status(400).send({
        error: `File is too big. Max ${Math.floor(
          fileSizeConfig.maxFileSize / (1024 * 1024)
        )} MB`,
      });
    }

    const ext = path.extname(fileName);
    const key = `files/${loggedUser._id}/${Date.now()}_${crypto.randomUUID()}${ext}`;
    const url = await r2Service.getPresignedPutUrl(key, contentType, 300);
    const publicUrl = r2Service.buildPublicUrl(key);

    return res.send({
      key,
      url,
      publicUrl,
      expiresIn: 300,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "Could not generate upload URL" });
  }
};

// Finalize the upload by creating a chat message referencing the uploaded file
exports.finalizeRoomUpload = async (req, res) => {
  try {
    const loggedUser = req.user;
    const { key, roomId, text, reply, contentType } = req.body;

    if (!key || !roomId) {
      return res.status(400).send({ error: "key and roomId are required" });
    }

    let attachmentType;
    if (contentType && contentType.includes("video")) {
      attachmentType = "video";
    } else if (contentType && contentType.includes("image")) {
      attachmentType = "image";
    } else if (contentType && contentType.includes("audio")) {
      attachmentType = "audio";
    } else if (contentType && contentType.includes("application")) {
      attachmentType = "file";
    } else {
      attachmentType = "file";
    }

    const senderId = loggedUser._id;
    // Store either a public URL if configured, or the R2 key to be resolved on the client/CDN layer
    const publicUrl = r2Service.buildPublicUrl(key);
    const body = publicUrl || key;

    let messageInfo = await chatRooms.createChatRoom({
      roomId: roomId,
      body,
      sender: senderId,
      attachmentType,
      reply: reply ? reply : null,
      text: text || "",
    });

    messageInfo = await messageInfo.populate("sender");

    res.send({
      success: "file attached",
      message: messageInfo,
    });

    io.to(roomId).emit("newRoomMessage", messageInfo);
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "Could not finalize upload" });
  }
};

// Generate a Cloudflare R2 pre-signed URL for private chat upload
exports.getPrivateUploadUrl = async (req, res) => {
  try {
    const loggedUser = req.user;
    const { fileName, contentType, fileSize } = req.body;

    if (!fileName || !contentType) {
      return res
        .status(400)
        .send({ error: "fileName and contentType are required" });
    }

    const fileSizeConfig = await maxFileSizeService.findMaxFileSize();
    if (
      fileSize &&
      fileSizeConfig &&
      Number(fileSize) > Number(fileSizeConfig.maxFileSize)
    ) {
      return res.status(400).send({
        error: `File is too big. Max ${Math.floor(
          fileSizeConfig.maxFileSize / (1024 * 1024)
        )} MB`,
      });
    }

    const ext = path.extname(fileName);
    // const key = `files/${loggedUser._id}/${Date.now()}_${crypto.randomUUID()}${ext}`;
    const key = `files/${loggedUser._id}/${crypto.randomUUID()}${ext}`;
    const url = await r2Service.getPresignedPutUrl(key, contentType, 300);
    // const url = await r2Service.getPresignedPostUrl(key, contentType, 300);
    const publicUrl = r2Service.buildPublicUrl(key);

    return res.send({ key, url, publicUrl, expiresIn: 300 });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "Could not generate upload URL" });
  }
};

// Finalize the private upload by creating a direct chat message
exports.finalizePrivateUpload = async (req, res) => {
  try {
    const loggedUser = req.user;
    const message = req.body;
    const {
      key,
      receiverId,
      text,
      reply,
      contentType,
      encrypted,
      encryptedFileKey,
      senderEncryptedFileKey,
      fileNonce,
      keyNonce,
      senderKeyNonce,
    } = message;

    if (!key || !receiverId) {
      return res.status(400).send({ error: "key and receiverId are required" });
    }

    let attachmentType;
    if (contentType && contentType.includes("video")) {
      attachmentType = "video";
    } else if (contentType && contentType.includes("image")) {
      attachmentType = "image";
    } else if (contentType && contentType.includes("audio")) {
      attachmentType = "audio";
    } else if (contentType && contentType.includes("application")) {
      attachmentType = "file";
    } else {
      attachmentType = "file";
    }

    // add new contact to the contactList in the user
    await contacts.addToContactList(loggedUser._id, receiverId);

    if (!message.messageSetting) {
      message.messageSetting = loggedUser.messageSetting;
    }

    let privateId;
    if (receiverId > loggedUser._id) {
      privateId = `${receiverId}&${loggedUser._id}`;
    } else {
      privateId = `${loggedUser._id}&${receiverId}`;
    }

    const senderId = loggedUser._id;
    const receiverInfo = await users.findUserById(receiverId);

    const publicUrl = r2Service.buildPublicUrl(key);
    const body = publicUrl || key;

    const chatData = {
      body,
      sender: senderId,
      receiver: receiverInfo._id,
      attachmentType,
      text: text,
      reply: reply ? reply : null,
    };

    if (encrypted) {
      chatData.encrypted = true;
      chatData.encryptedFileKey = encryptedFileKey;
      chatData.senderEncryptedFileKey = senderEncryptedFileKey;
      chatData.fileNonce = fileNonce;
      chatData.keyNonce = keyNonce;
      chatData.senderKeyNonce = senderKeyNonce;
    }

    let messageInfo = await directChatMessages.createDirectChat(chatData);
    await contacts.addUnreadMessage(receiverInfo._id, senderId, messageInfo._id);
    await contacts.addLastMessage(senderId, receiverInfo._id, messageInfo._id);
    messageInfo = await messageInfo.populate("sender");
    messageInfo = await messageInfo.populate("receiver");

    res.send({ success: "file sent", message: messageInfo });
    io.to(privateId).emit("newPrivateMessage", messageInfo);
    io.to(receiverInfo.id).emit("notification", {
      id: messageInfo.sender.id,
      data: `New Message from ${messageInfo.sender.username}`,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "Could not finalize upload" });
  }
};

// get direct chat messages
exports.getDirectPrivateChatMessages = async (req, res) => {
  const loggedUser = req.user;
  const receiverId = req.params.receiverId;
  let skip = req.query.skip;
  let limit = req.query.limit;
  try {
    const limitAndSkipValues = limitAndSkipValidation.limitAndSkipValues(
      limit,
      skip
    );
    skip = limitAndSkipValues.skip;
    limit = limitAndSkipValues.limit;
    const websiteSettings = await websiteSettingsService.findWebsiteSettings();
    await contacts.setUnreadMessage(loggedUser._id, receiverId, 0);
    const allDirectChatMessages =
      await directChatMessages.findAllDirectChatByPrivateIdAPI(
        loggedUser._id,
        receiverId,
        limit ? limit : websiteSettings[0].control_maximum_cache_messages,
        skip
      );
    res.send(allDirectChatMessages);
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error in get private chat messages",
    });
  }
};

exports.privateFile = async (req, res) => {
  const loggedUser = req.user;
  console.log("private file start");
  try {
    console.log(`req.body:  ${JSON.stringify(req.body)}`);
    const message = req.body;
    if (req.file) {
      const image = req.file.filename;
      console.log(image);
      const mimetype = req.file.mimetype;
      let attachmentType;
      if (mimetype.includes("video")) {
        attachmentType = "video";
      } else if (mimetype.includes("image")) {
        attachmentType = "image";
      } else if (mimetype.includes("application")) {
        attachmentType = "file";
      }

      let privateId;
      if (message.receiverId > loggedUser._id) {
        privateId = `${message.receiverId}&${loggedUser._id}`;
      } else {
        privateId = `${loggedUser._id}&${message.receiverId}`;
      }

      // add new contact to the contactList in the user
      await contacts.addToContactList(loggedUser._id, message.receiverId);

      if (!message.messageSetting) {
        message.messageSetting = loggedUser.messageSetting;
      }

      const senderId = loggedUser._id;
      const fileName = `/files/${senderId}/${image}`;
      const receiverInfo = await users.findUserById(message.receiverId);
      const reply = req.body.reply;
      let messageInfo = await directChatMessages.createDirectChat({
        body: fileName,
        sender: senderId,
        receiver: receiverInfo._id,
        attachmentType: attachmentType,
        text: message.text,
        reply: reply ? reply : null,
      });
      await contacts.addUnreadMessage(receiverInfo._id, senderId, messageInfo._id);
      await contacts.addLastMessage(senderId, receiverInfo._id, messageInfo._id);
      messageInfo = await messageInfo.populate("sender");
      messageInfo = await messageInfo.populate("receiver");
      res.send({
        success: "file sent",
      });
      io.to(privateId).emit("newPrivateMessage", messageInfo);
      io.to(receiverInfo.id).emit("notification", {
        id: messageInfo.sender.id,
        data: `New Message from ${messageInfo.sender.username}`,
      });
      console.log("private file end");
    } else {
      return res.status(400).send({
        error: "error in file message",
      });
    }
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error in file message",
    });
  }
};

exports.kickOutUser = async (req, res) => {
  const loggedUser = req.user;
  const kickOutMessage = req.body;
  const serverName = req.body.serverName;
  const kickedUserId = kickOutMessage.userId.trim();
  const date = new Date();
  try {
    const serverInfo = await servers.findServerByName(serverName);
    const kickedUserInfo = await users.findUserById(kickedUserId);
    let kickTo = 0;
    if (serverInfo.kickOutTime.days > 0) {
      kickTo += 86400000 * serverInfo.kickOutTime.days;
    }

    if (serverInfo.kickOutTime.hours) {
      kickTo += 3600000 * serverInfo.kickOutTime.hours;
    }

    if (serverInfo.kickOutTime.minutes) {
      kickTo += 60000 * serverInfo.kickOutTime.minutes;
    }
    date.setTime(date.getTime() + kickTo);
    const kickUser = await rooms.kickOutUser(
      kickOutMessage.roomId,
      kickedUserId,
      date
    );
    return res.send({
      success: "user has been kicked",
    });
    // } else {
    //     res.send({
    //         success: 'user has been kicked'
    //     });
    // }
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error in kick user",
    });
  }
};

exports.removeMessage = async (req, res) => {
  const messageId = req.body.messageId;
  if (!messageId) {
    return res.status(400).send({
      error: "messageId or roomId is not valid",
    });
  }
  try {
    const removedMessage = await chatRooms.removeMessage(messageId);
    if (removedMessage.body) {
      const bodyStr = String(removedMessage.body);
      // Local legacy file cleanup
      if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
        const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
        const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
        try {
          await fs.unlink(imagePath);
        } catch (e) {}
      }
      // R2 deletion (if message stores a key or a public URL)
      const publicBase = r2Service.publicBaseUrl;
      let r2Key = null;
      if (publicBase && bodyStr.startsWith(publicBase)) {
        // strip base URL
        r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
      } else if (
        !bodyStr.startsWith("files/") &&
        !bodyStr.startsWith("/files/") &&
        !bodyStr.startsWith("http://") &&
        !bodyStr.startsWith("https://")
      ) {
        // looks like a raw key
        r2Key = bodyStr;
      }
      if (r2Key) {
        try {
          await r2Service.deleteObject(r2Key);
        } catch (e) {}
      }
    }
    if (removedMessage._id) {
      return res.send({
        msg: "message has been deleted",
      });
    }
    return res.status(404).send({
      error: "messageId doesn't exists",
    });
  } catch (err) {
    return res.status(400).send({
      error: "messageId or roomId is not valid",
    });
  }
};

exports.userRemoveMessage = async (req, res) => {
  const messageId = req.body.messageId;
  const loggedUser = req.user;
  if (!messageId) {
    return res.status(400).send({
      error: "messageId or roomId is not valid 1",
    });
  }
  try {
    const message = await chatRooms.findMessageById(messageId);
    console.log("message: ", message.sender._id.toString(), loggedUser._id.toString());
    if (message.sender._id.toString() !== loggedUser._id.toString()) {
      return res.status(400).send({
        error: "You are not allowed to delete this message",
      });
    }
    const removedMessage = await chatRooms.removeMessage(messageId);
    if (removedMessage.body) {
      const bodyStr = String(removedMessage.body);
      // Local legacy file cleanup
      if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
        const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
        const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
        try {
          await fs.unlink(imagePath);
        } catch (e) {
          console.log("error deleting local file: ", e);
        }
      }
      // R2 deletion (if message stores a key or a public URL)
      const publicBase = r2Service.publicBaseUrl;
      let r2Key = null;
      if (publicBase && bodyStr.startsWith(publicBase)) {
        // strip base URL
        r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
      } else if (
        !bodyStr.startsWith("files/") &&
        !bodyStr.startsWith("/files/") &&
        !bodyStr.startsWith("http://") &&
        !bodyStr.startsWith("https://")
      ) {
        // looks like a raw key
        r2Key = bodyStr;
      }
      if (r2Key) {
        try {
          await r2Service.deleteObject(r2Key);
        } catch (e) {
          console.log("error deleting R2 object: ", e);
        }
      }
    }
    if (removedMessage._id) {
      return res.send({
        msg: "message has been deleted",
      });
    }
    return res.status(404).send({
      error: "messageId doesn't exists",
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "messageId or roomId is not valid",
    });
  }
};

exports.removePrivateMessage = async (req, res) => {
  const messageId = req.body.messageId;
  if (!messageId) {
    return res.status(400).send({
      error: "messageId or roomId is not valid",
    });
  }
  try {
    const removedMessage = await directChatMessages.removeMessage(messageId);
    if (removedMessage.body) {
      const bodyStr = String(removedMessage.body);
      if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
        const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
        const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
        try {
          await fs.unlink(imagePath);
        } catch (e) {}
      }
      const publicBase = r2Service.publicBaseUrl;
      let r2Key = null;
      if (publicBase && bodyStr.startsWith(publicBase)) {
        r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
      } else if (
        !bodyStr.startsWith("files/") &&
        !bodyStr.startsWith("/files/") &&
        !bodyStr.startsWith("http://") &&
        !bodyStr.startsWith("https://")
      ) {
        r2Key = bodyStr;
      }
      if (r2Key) {
        try {
          await r2Service.deleteObject(r2Key);
        } catch (e) {}
      }
    }

    if (!removedMessage) {
      return res.status(404).send({
        error: "messageId doesn't exists",
      });
    }

    // Update last_message for both users
    const senderId = removedMessage.sender;
    const receiverId = removedMessage.receiver;
    const latestMessage = await directChatMessages.findLatestMessageBetweenUsers(senderId, receiverId);
    await contacts.updateLastMessageAfterDeletion(
      senderId, receiverId,
      latestMessage ? latestMessage._id : null,
      latestMessage ? latestMessage.createdAt : null
    );

    return res.send({
      msg: "message has been deleted",
    });
  } catch (err) {
    return res.status(400).send({
      error: "messageId or roomId is not valid",
    });
  }
};

exports.userRemovePrivateMessage = async (req, res) => {
  const loggedUser = req.user;
  const messageId = req.body.messageId;
  if (messageId === undefined || messageId === null || messageId === "") {
    console.log("messageId is not valid 2: ", messageId);
    return res.status(400).send({
      error: "messageId or roomId is not valid 2",
    });
  }
  try {
    const message = await directChatMessages.findMessageById(messageId);
    if (message.sender._id.toString() !== loggedUser._id.toString()) {
      return res.status(400).send({
        error: "You are not allowed to delete this message",
      });
    }
    let privateId;
    if (message.receiver._id > loggedUser._id) {
      privateId = `${message.receiver._id}&${loggedUser._id}`;
    } else {
      privateId = `${loggedUser._id}&${message.receiver._id}`;
    }
    const removedMessage = await directChatMessages.removeMessage(messageId);
    if (removedMessage.body) {
      const bodyStr = String(removedMessage.body);
      if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
        const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
        const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
        try {
          await fs.unlink(imagePath);
        } catch (e) {}
      }
      const publicBase = r2Service.publicBaseUrl;
      let r2Key = null;
      if (publicBase && bodyStr.startsWith(publicBase)) {
        r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
      } else if (
        !bodyStr.startsWith("files/") &&
        !bodyStr.startsWith("/files/") &&
        !bodyStr.startsWith("http://") &&
        !bodyStr.startsWith("https://")
      ) {
        r2Key = bodyStr;
      }
      if (r2Key) {
        try {
          await r2Service.deleteObject(r2Key);
        } catch (e) {}
      }
    }

    // Update last_message for both users
    const senderId = removedMessage.sender;
    const receiverId = removedMessage.receiver;
    const latestMessage = await directChatMessages.findLatestMessageBetweenUsers(senderId, receiverId);
    await contacts.updateLastMessageAfterDeletion(
      senderId, receiverId,
      latestMessage ? latestMessage._id : null,
      latestMessage ? latestMessage.createdAt : null
    );

    if (removedMessage) {
      io.to(privateId).emit("deletedMessage", removedMessage);
      return res.send({
        msg: "message has been deleted",
      });
    }
    return res.status(404).send({
      error: "messageId doesn't exists",
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "messageId or roomId is not valid",
    });
  }
};

exports.getUserChat = async (req, res) => {
  const receiverId = req.params.receiverId;
  const senderId = req.params.senderId;
  let skip = req.query.skip;
  let limit = req.query.limit;
  try {
    const limitAndSkipValues = limitAndSkipValidation.limitAndSkipValues(
      limit,
      skip
    );
    skip = limitAndSkipValues.skip;
    limit = limitAndSkipValues.limit;
    const websiteSettings = await websiteSettingsService.findWebsiteSettings();
    const allDirectChatMessages =
      await directChatMessages.findAllDirectChatByPrivateIdAPI(
        senderId,
        receiverId,
        limit ? limit : websiteSettings[0].control_maximum_cache_messages,
        skip
      );
    res.send(allDirectChatMessages);
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error in get private chat messages",
    });
  }
};

exports.getReports = async (req, res) => {
  const allReports = await reports.findAllReports();
  return res.send(allReports);
};

exports.createReport = async (req, res) => {
  const userInfo = req.user;
  try {
    const createdReport = await reports.createReport({
      reporter: userInfo.id,
      against: req.body.against,
      description: req.body.description,
    });
    if (createdReport)
      return res.send({
        success: "ok",
      });

    return res.status(400).send({
      error: "report is not valid",
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "report is not valid",
    });
  }
};

exports.deleteReport = async (req, res) => {
  try {
    const deletedReport = await reports.deleteReport(req.params.reportId);
    if (deletedReport) return res.send(deletedReport);

    return res.status(400).send({
      error: "report is not valid",
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "report is not valid",
    });
  }
};

exports.reportMessage = async (req, res) => {
  try {
    const { messageId, messageType, description } = req.body;

    if (!messageId || !messageType || !description) {
      return res.status(400).send({
        error: "messageId, messageType, and description are required",
      });
    }

    if (!["DirectChat", "ChatRoom"].includes(messageType)) {
      return res.status(400).send({
        error: "messageType must be 'DirectChat' or 'ChatRoom'",
      });
    }

    let message;
    if (messageType === "ChatRoom") {
      message = await chatRooms.findMessageById(messageId);
    } else {
      message = await directChatMessages.findMessageById(messageId);
    }

    if (!message) {
      return res.status(404).send({ error: "Message not found" });
    }

    const reportData = {
      reporter: req.user.id,
      against: message.sender,
      reportType: "message",
      messageId,
      messageType,
      description,
    };

    if (messageType === "ChatRoom" && message.roomId) {
      reportData.roomId = message.roomId;
    }

    const createdReport = await reports.createReport(reportData);
    return res.send({ success: "Message reported" });
  } catch (err) {
    console.log(err);
    return res.status(400).send({ error: "Could not report message" });
  }
};

exports.getMessageReports = async (req, res) => {
  try {
    const messageReports = await reports.findMessageReports();
    return res.send(messageReports);
  } catch (err) {
    console.log(err);
    return res.status(400).send({ error: "Could not fetch message reports" });
  }
};

exports.dismissReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    const updatedReport = await reports.updateReportStatus(reportId, "dismissed");
    if (!updatedReport) {
      return res.status(404).send({ error: "Report not found" });
    }
    return res.send({ success: "Report dismissed" });
  } catch (err) {
    console.log(err);
    return res.status(400).send({ error: "Could not dismiss report" });
  }
};

exports.resolveReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    const report = await reports.findReports(reportId);

    if (!report) {
      return res.status(404).send({ error: "Report not found" });
    }

    if (report.reportType !== "message" || !report.messageId) {
      return res.status(400).send({
        error: "This report does not have an associated message",
      });
    }

    if (report.messageType === "ChatRoom") {
      await chatRooms.removeMessage(report.messageId);
    } else {
      await directChatMessages.removeMessage(report.messageId);
    }

    await reports.deleteReport(reportId);
    return res.send({ success: "Message deleted and report resolved" });
  } catch (err) {
    console.log(err);
    return res.status(400).send({ error: "Could not resolve report" });
  }
};

// Get media (images and videos) for a room
exports.getRoomMedia = async (req, res) => {
  try {
    const { roomId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;

    const media = await chatRooms.findMediaByRoomId(roomId, limit, skip);
    const total = await chatRooms.countMediaByRoomId(roomId);

    return res.send({
      total,
      media,
    });
  } catch (err) {
    console.error(err);
    return res.status(400).send({
      error: "Error fetching room media",
    });
  }
};

// Get signed download URL for room file
exports.getRoomDownloadUrl = async (req, res) => {
  try {
    const { messageId } = req.body;

    if (!messageId) {
      return res.status(400).send({ error: "messageId is required" });
    }

    const message = await chatRooms.findMessageById(messageId);
    if (!message) {
      return res.status(404).send({ error: "Message not found" });
    }

    // Extract R2 key from message body
    const bodyStr = String(message.body);
    const publicBase = r2Service.publicBaseUrl;
    let r2Key = null;

    if (publicBase && bodyStr.startsWith(publicBase)) {
      r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
    } else if (
      !bodyStr.startsWith("files/") &&
      !bodyStr.startsWith("/files/") &&
      !bodyStr.startsWith("http://") &&
      !bodyStr.startsWith("https://")
    ) {
      r2Key = bodyStr;
    } else if (bodyStr.startsWith("files/")) {
      r2Key = bodyStr;
    }

    if (!r2Key) {
      return res.status(400).send({ error: "Cannot generate download URL for this file" });
    }

    const signedUrl = await r2Service.getPresignedGetUrl(r2Key, 300);

    return res.send({
      url: signedUrl,
      expiresIn: 300,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "Could not generate download URL" });
  }
};

// Get signed download URL for private file
exports.getPrivateDownloadUrl = async (req, res) => {
  try {
    const loggedUser = req.user;
    const { messageId } = req.body;

    if (!messageId) {
      return res.status(400).send({ error: "messageId is required" });
    }

    const message = await directChatMessages.findMessageById(messageId);
    if (!message) {
      return res.status(404).send({ error: "Message not found" });
    }

    // Check if user is sender or receiver
    const isSender = message.sender._id.toString() === loggedUser._id.toString();
    const isReceiver = message.receiver._id.toString() === loggedUser._id.toString();

    if (!isSender && !isReceiver) {
      return res.status(403).send({ error: "Not authorized to access this file" });
    }

    // Extract R2 key from message body
    const bodyStr = String(message.body);
    const publicBase = r2Service.publicBaseUrl;
    let r2Key = null;

    if (publicBase && bodyStr.startsWith(publicBase)) {
      r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
    } else if (
      !bodyStr.startsWith("files/") &&
      !bodyStr.startsWith("/files/") &&
      !bodyStr.startsWith("http://") &&
      !bodyStr.startsWith("https://")
    ) {
      r2Key = bodyStr;
    } else if (bodyStr.startsWith("files/")) {
      r2Key = bodyStr;
    }

    if (!r2Key) {
      return res.status(400).send({ error: "Cannot generate download URL for this file" });
    }

    const signedUrl = await r2Service.getPresignedGetUrl(r2Key, 300);

    return res.send({
      url: signedUrl,
      expiresIn: 300,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "Could not generate download URL" });
  }
};

// Delete entire conversation between logged-in user and another user
exports.deleteConversation = async (req, res) => {
  const loggedUser = req.user;
  const otherUserId = req.params.otherUserId;

  if (!otherUserId) {
    return res.status(400).send({ error: "otherUserId is required" });
  }

  try {
    const otherUser = await users.findUserById(otherUserId);
    if (!otherUser) {
      return res.status(404).send({ error: "User not found" });
    }

    // Fetch all messages (lean, only _id + body for file cleanup)
    const messages = await directChatMessages.findAllMessagesBetweenUsers(
      loggedUser._id,
      otherUserId
    );

    // Delete file attachments
    for (const msg of messages) {
      if (msg.body) {
        await deleteMessageFile(String(msg.body));
      }
    }

    // Bulk delete all messages
    const result = await directChatMessages.deleteAllMessagesBetweenUsers(
      loggedUser._id,
      otherUserId
    );

    // Clear contact entries (keep relationship, null out last message)
    await contacts.clearConversation(loggedUser._id, otherUserId);

    // Build private room ID (larger id first)
    let privateId;
    if (otherUserId > loggedUser._id) {
      privateId = `${otherUserId}&${loggedUser._id}`;
    } else {
      privateId = `${loggedUser._id}&${otherUserId}`;
    }

    // Notify both users via socket
    const payload = { deletedBy: loggedUser._id, otherUserId };
    io.to(privateId).emit("conversationDeleted", payload);
    io.to(otherUserId).emit("conversationDeleted", payload);

    return res.send({
      msg: "Conversation deleted successfully",
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({ error: "Could not delete conversation" });
  }
};
