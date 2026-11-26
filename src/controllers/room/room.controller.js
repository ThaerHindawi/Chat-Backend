const path = require("path");
const fs = require("fs/promises");
const User = require("../../services/User.service");
const Room = require("../../services/Room.service");
const ChatRoom = require("../../services/ChatRoom.service");
const limitAndSkipValidation = require("../../utils/limitAndSkipValidation");
const WebsiteSettingsService = require("../../services/WebsiteSettings.service");
const users = new User();
const rooms = new Room();
const chatRooms = new ChatRoom();

const websiteSettingsService = new WebsiteSettingsService();

exports.addRoom = async (req, res) => {
  // console.log(req.body);
  let password = "";
  if (req.body.password) {
    password = await users.cryptPassword(req.body.password);
  }

  // console.log(password);
  let icon = `/assets/img/default_room.svg`;
  if (req.file) {
    icon = `/rooms/icons/${req.user.id}/${req.file.filename}`;
  }
  try {
    const count = await rooms.findRoomCount();
    const createdRoom = await rooms.createRoom({
      roomName: req.body.roomName,
      sling: req.body.sling,
      title: req.body.title,
      description: req.body.description,
      icon: icon,
      password: password,
      priority: count,
    });
    res.send(createdRoom);
  } catch (err) {
    console.log(err);
    // delete image in case of error
    const imagePath = path.join(__dirname, `../../../uploads/${icon}`);
    try {
      if (imagePath.includes("rooms")) {
        await fs.unlink(imagePath);
      }
      res.status(400).send({
        error: "bad request",
      });
    } catch (err2) {
      console.error(err2);
    }
  }
};

exports.viewRooms = async (req, res) => {
  let allRooms = [];
  let skip = req.query.skip;
  let limit = req.query.limit;
  try {
    const limitAndSkipValues = limitAndSkipValidation.limitAndSkipValues(
      limit,
      skip
    );
    skip = limitAndSkipValues.skip;
    limit = limitAndSkipValues.limit;
    allRooms = await rooms.findAllRooms(limit, skip);
    res.send(allRooms);
  } catch (err) {
    res.status(400).send({
      error: "bad request",
    });
  }
};

exports.removeRoom = async (req, res) => {
  try {
    const deletedRoom = await rooms.deleteRoom(req.params.roomId);
    const imagePath = path.join(
      __dirname,
      `../../../uploads/${deletedRoom.icon}`
    );
    await fs.unlink(imagePath);
    res.send({
      success: "ok",
    });
  } catch (err) {
    console.error(err);
    res.status(400).send({
      error: "bad request",
    });
  }
};

exports.editRoom = async (req, res) => {
  let password = null;
  const roomId = req.params.roomId;
  try {
    if (req.body.password) {
      password = await users.cryptPassword(req.body.password);
    }
    const roomInfo = await rooms.findRoomById(roomId);
    let icon = null;
    if (req.file) {
      icon = `/rooms/icons/${req.user.id}/${req.file.filename}`;
      const imagePath = path.join(
        __dirname,
        `../../../uploads/${roomInfo.icon}`
      );
      await fs.unlink(imagePath);
    }
    const updatedRoom = await rooms.updateRoom(roomId, {
      roomName:
        req.body.roomName !== undefined ? req.body.roomName : roomInfo.roomName,
      sling: req.body.sling !== undefined ? req.body.sling : roomInfo.sling,
      title: req.body.title !== undefined ? req.body.title : roomInfo.title,

      description:
        req.body.description !== undefined
          ? req.body.description
          : roomInfo.description,
      icon: `${icon ? icon : roomInfo.icon}`,
      password: password !== undefined ? password : roomInfo.password,
      private: req.body.private,
      priority:
        req.body.priority !== undefined ? req.body.priority : roomInfo.priority,
      greeting:
        req.body.greeting !== undefined ? req.body.greeting : roomInfo.greeting,
      enable_ads_text:
        req.body.enable_ads_text !== undefined
          ? req.body.enable_ads_text
          : roomInfo.enable_ads_text,
      ads_text:
        req.body.ads_text !== undefined ? req.body.ads_text : roomInfo.ads_text,
      maxUsers:
        req.body.maxUsers !== undefined ? req.body.maxUsers : roomInfo.maxUsers,
      memberOnly:
        req.body.memberOnly !== undefined
          ? req.body.memberOnly
          : roomInfo.memberOnly,
      enable_video_call_button:
        req.body.enable_video_call_button !== undefined
          ? req.body.enable_video_call_button
          : roomInfo.enable_video_call_button,
      enable_audio_call_button:
        req.body.enable_audio_call_button !== undefined
          ? req.body.enable_audio_call_button
          : roomInfo.enable_audio_call_button,
      adminOnly:
        req.body.adminOnly !== undefined
          ? req.body.adminOnly
          : roomInfo.adminOnly,
    });
    res.send(updatedRoom);
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "bad request",
    });
  }
};

exports.findRoom = async (req, res) => {
  try {
    const loggedUser = req.user;
    const roomId = req.body.roomId;
    const password = req.body.password;

    let roomInfo = await rooms.findRoomById(roomId);

    if (roomInfo.memberOnly) {
      if (loggedUser.role === "GUEST") {
        return res.status(403).send({
          error: "this room for member only",
        });
      }
    }

    // find kicked user
    const findKickOutUser = await rooms.findKickOutUser(roomId, loggedUser._id);
    console.log("findKickOutUser: " + findKickOutUser);
    if (findKickOutUser) {
      console.log(
        "findKickOutUser.kickUsersOut[0].kickTo.getTime() > Date.now(): " +
          findKickOutUser.kickUsersOut[0].kickTo.getTime() >
          Date.now()
      );
      if (findKickOutUser.kickUsersOut[0].kickTo.getTime() > Date.now()) {
        return res.status(400).send({
          error:
            "you have been kicked from this room wait until you finish your punishment",
        });
      }
      const removeKickOutUser = await rooms.removeKickOutUser(
        roomId,
        loggedUser._id
      );
      console.log("removeKickOutUser: " + removeKickOutUser);
    }

    if (roomInfo.participants?.length > roomInfo.maxUsers) {
      return res.status(400).send({
        error: `close room max allowed users ${roomInfo.maxUsers}`,
      });
    }
    if (roomInfo.private) {
      if (password) {
        const isAuthenticate = await rooms.comparePassword(
          password,
          roomInfo.password
        );
        if (!isAuthenticate) {
          return res.status(401).send({
            error: "wrong password",
          });
        }
      }
    }
    const updatedRoomInfo = await rooms.addParticipant(
      roomInfo._id,
      loggedUser.id
    );
    if (updatedRoomInfo) {
      return res.send(updatedRoomInfo);
    }
    return res.send(roomInfo);
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error_in_get_room",
    });
  }
};

exports.getRoom = async (req, res) => {
  try {
    const sling = req.params.sling;

    let roomInfo = await rooms.findRoomBySling(sling);

    if (roomInfo.private) {
      return res.status(401).send({
        error: "this room is private you must login to access it",
      });
    }

    return res.send(roomInfo);
  } catch (err) {
    console.log(err);
    res.status(404).send({
      error: "Room does not exits",
    });
  }
};

exports.getRoomById = async (req, res) => {
  try {
    const id = req.params.id;

    let roomInfo = await rooms.findRoomById(id);

    if (roomInfo.private) {
      return res.status(401).send({
        error: "this room is private you must login to access it",
      });
    }

    return res.send(roomInfo);
  } catch (err) {
    console.log(err);
    res.status(404).send({
      error: "Room does not exits",
    });
  }
};

exports.findMessages = async (req, res) => {
  const sling = req.params.sling;
  let skip = req.query.skip;
  let limit = req.query.limit;
  try {
    const limitAndSkipValues = limitAndSkipValidation.limitAndSkipValues(
      limit,
      skip
    );
    skip = limitAndSkipValues.skip;
    limit = limitAndSkipValues.limit;

    const roomInfo = await rooms.findRoomBySling(sling);
    // control_maximum_cache_messages
    const websiteSettings = await websiteSettingsService.findWebsiteSettings();
    chatRooms
      .findAllChatRoomByRoomIdForAPI(
        roomInfo.id,
        limit ? limit : websiteSettings[0].control_maximum_cache_messages,
        skip
      )
      .then((roomMessages) => {
        res.send(roomMessages);
      })
      .catch((err) => {
        console.log(err);
        res.status(400).send({
          error: "error_in_room_id",
        });
      });
  } catch (err) {
    console.log(err);
    res.status(500).send({
      error: "Internal Server Error",
    });
  }
};
exports.findMessagesById = async (req, res) => {
  const id = req.params.id;
  let skip = req.query.skip;
  let limit = req.query.limit;
  try {
    const limitAndSkipValues = limitAndSkipValidation.limitAndSkipValues(
      limit,
      skip
    );
    skip = limitAndSkipValues.skip;
    limit = limitAndSkipValues.limit;
    // console.log(id);
    const roomInfo = await rooms.findRoomById(id);
    // console.log(roomInfo);
    // control_maximum_cache_messages
    const websiteSettings = await websiteSettingsService.findWebsiteSettings();
    chatRooms
      .findAllChatRoomByRoomIdForAPI(
        roomInfo.id,
        limit ? limit : websiteSettings[0].control_maximum_cache_messages,
        skip
      )
      .then((roomMessages) => {
        res.send(roomMessages);
      })
      .catch((err) => {
        console.log(err);
        res.status(400).send({
          error: "error_in_room_id",
        });
      });
  } catch (err) {
    console.log(err);
    res.status(500).send({
      error: "Internal Server Error",
    });
  }
};

exports.findAdsText = async (req, res) => {
  const roomId = req.params.roomId;
  try {
    const adsText = await rooms.findAdsText(roomId);
    res.send(adsText);
  } catch (err) {
    res.status(400).send({
      error: "error ads text",
    });
  }
};

// Find Greeting Text
exports.findGreetingText = async (req, res) => {
  const roomId = req.params.roomId;
  try {
    const findGreetingText = await rooms.findGreetingText(roomId);
    res.send(findGreetingText);
  } catch (err) {
    res.status(400).send({
      error: "error in greeting",
    });
  }
};

// find room participants
exports.findRoomParticipants = async (req, res) => {
  const roomId = req.params.roomId;
  const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
    req.query.limit,
    req.query.skip
  );
  try {
    const findRoomParticipants = await rooms.findParticipants(
      roomId,
      limit,
      skip
    );
    return res.send(findRoomParticipants);
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error in find room users",
    });
  }
};

exports.removeMessages = async (req, res) => {
  const roomId = req.params.roomId;
  const amount = req.body.amount;
  console.log("amount", amount);
  try {
    const findMessagesByRoomId = await chatRooms.findMessagesByRoomId(
      roomId,
      amount
    );

    await Promise.all(
      findMessagesByRoomId.map(async (message) => {
        const removedMessage = await chatRooms.removeMessage(message.id);

        if (removedMessage.body) {
          const imagePath = path.join(
            __dirname,
            `../../../uploads/${removedMessage.body}`
          );
          await fs.unlink(imagePath);
        }
      })
    );

    return res.send({
      message: "Messages and associated files deleted successfully!",
    });
  } catch (err) {
    console.log("Error during message deletion:", err);
    res.status(400).send({
      error: "Error during message deletion",
    });
  }
};
