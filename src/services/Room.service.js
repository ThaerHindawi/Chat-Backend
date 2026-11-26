const RoomModel = require("../models/Room.model");
const bcrypt = require("bcrypt");
module.exports = class Room {
  constructor() {}

  // create room
  createRoom(roomInfo) {
    const result = RoomModel.create(roomInfo);
    return result;
  }

  // update room
  updateRoom(roomId, roomInfo) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
      },
      roomInfo,
      {
        new: true,
      }
    );
    return result;
  }

  // find room by Id
  findRoomById(roomId) {
    const result = RoomModel.findById(
      {
        _id: roomId,
      },
      {
        allowAdsText: 1,
        private: 1,
        currentUserCount: 1,
        adsText: 1,
        greeting: 1,
        priority: 1,
        maxUsers: 1,
        memberOnly: 1,
        id: 1,
        roomName: 1,
        description: 1,
        icon: 1,
        kickUsersOut: 1,
        allowVideoCall: 1,
        allowAudioCall: 1,
        sling: 1,
        title: 1,
        adminOnly: 1,
      }
    );
    return result;
  }

  // find room by sling
  findRoomBySling(sling) {
    const result = RoomModel.findOne(
      {
        sling: sling,
      },
      {
        allowAdsText: 1,
        private: 1,
        currentUserCount: 1,
        adsText: 1,
        greeting: 1,
        priority: 1,
        maxUsers: 1,
        memberOnly: 1,
        id: 1,
        roomName: 1,
        description: 1,
        icon: 1,
        kickUsersOut: 1,
        allowVideoCall: 1,
        allowAudioCall: 1,
        sling: 1,
        title: 1,
        adminOnly: 1,
      }
    );
    return result;
  }

  // find kick out users
  findKickOutUsers(roomId) {
    const result = RoomModel.findOne(
      {
        _id: roomId,
      },
      {
        kickUsersOut: 1,
      }
    );
    return result;
  }

  // find kick out user
  findKickOutUser(roomId, userId) {
    const result = RoomModel.findOne({
      _id: roomId,
      "kickUsersOut.userId": userId,
    });
    return result;
  }

  // find muted user
  findMutedUser(roomId, userId) {
    const result = RoomModel.findOne({
      _id: roomId,
      "mutedUsers.userId": userId,
    });
    return result;
  }

  // remove kick out user
  removeKickOutUser(roomId, userId) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
      },
      {
        $pull: {
          kickUsersOut: {
            userId: userId,
          },
        },
      },
      {
        multi: true,
        new: true,
      }
    );
    return result;
  }

  // remove muted user
  removeMutedUser(roomId, userId) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
      },
      {
        $pull: {
          mutedUsers: {
            userId: userId,
          },
        },
      },
      {
        multi: true,
        new: true,
      }
    );
    return result;
  }

  // find all rooms
  findAllRooms(limit = 8, offset = 0) {
    const result = RoomModel.find(
      {
        status: 1,
      },
      {
        password: 0,
      }
    )
      .limit(limit)
      .skip(offset);
    return result;
  }

  // find all rooms
  findAllSlingRooms() {
    const result = RoomModel.find(
      {
        status: 1,
      },
      {
        sling: 1,
      }
    );
    return result;
  }

  // update room status
  updateRoomStatus(roomId, newStatus = 1) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
      },
      {
        $set: {
          status: newStatus,
          updatedAt: Date.now(),
        },
      }
    );
    return result;
  }

  // delete room
  deleteRoom(roomId) {
    const result = RoomModel.findOneAndDelete({
      _id: roomId,
    });
    return result;
  }

  // kick out User
  kickOutUser(roomId, userId, to) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
        "kickUsersOut.userId": {
          $ne: userId,
        },
      },
      {
        $addToSet: {
          kickUsersOut: {
            userId: userId,
            kickTo: to,
          },
        },
      },
      {
        new: true,
      }
    );
    return result;
  }

  // mute user
  muteUser(roomId, userId, to) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
        "mutedUsers.userId": {
          $ne: userId,
        },
      },
      {
        $addToSet: {
          mutedUsers: {
            userId: userId,
            mutedTo: to,
          },
        },
      },
      {
        new: true,
      }
    );
    return result;
  }

  // add participant to private room
  addParticipantToPrivateRoom(roomId, userId) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
        "participant.userId": {
          $ne: userId,
        },
      },
      {
        $addToSet: {
          participant: userId,
        },
      },
      {
        new: true,
      }
    );
    return result;
  }

  // compare room password
  async comparePassword(password, roomPassword) {
    return bcrypt.compareSync(password, roomPassword);
  }

  // edit ads text
  editAdsText(roomId, ads_text) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
      },
      {
        $set: {
          ads_text: ads_text,
        },
      },
      {
        new: true,
      }
    );
    return result;
  }

  // find ads text
  findAdsText(roomId) {
    const result = RoomModel.findOne(
      {
        _id: roomId,
      },
      {
        _id: 0,
        ads_text: 1,
      }
    );
    return result;
  }

  // find greeting text
  findGreetingText(roomId) {
    const result = RoomModel.findOne(
      {
        _id: roomId,
      },
      {
        _id: 0,
        greeting: 1,
      }
    );
    return result;
  }

  // find count text
  findRoomCount() {
    const result = RoomModel.countDocuments({});
    return result;
  }

  // find priority
  findRoomPriority(priority) {
    const result = RoomModel.findOne({
      priority: priority,
    });
    return result;
  }

  // add participant to the room
  addParticipant(roomId, userId) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
        participants: {
          $ne: userId,
        },
      },
      {
        $addToSet: {
          participants: userId,
        },
      },
      {
        new: true,
        allowAdsText: 1,
        private: 1,
        currentUserCount: 1,
        adsText: 1,
        greeting: 1,
        priority: 1,
        maxUsers: 1,
        memberOnly: 1,
        id: 1,
        roomName: 1,
        description: 1,
        icon: 1,
        kickUsersOut: 1,
        allowVideoCall: 1,
        allowAudioCall: 1,
      }
    );
    return result;
  }

  countAllRooms() {
    const result = RoomModel.countDocuments({
      status: 1,
    });
    return result;
  }

  // remove participant from room
  removeParticipant(roomId, userId) {
    const result = RoomModel.findOneAndUpdate(
      {
        _id: roomId,
      },
      {
        $pull: {
          participants: userId,
        },
      },
      {
        new: true,
      }
    );
    return result;
  }

  // find participants
  findParticipants(roomId, limit, skip) {
    const result = RoomModel.findOne(
      {
        _id: roomId,
      },
      {
        id: 1,
        participants: {
          $slice: [skip, limit],
        },
      }
    ).populate("participants", {
      _id: 1,
      userName: 1,
      birthday: 1,
      role: 1,
      gender: 1,
      icon: 1,
      country: 1,
    });
    return result;
  }

  // find participant
  findParticipant(roomId, userId) {
    console.log(roomId, userId);
    const result = RoomModel.findOne(
      {
        _id: roomId,
      },
      {
        participants: {
          $elemMatch: {
            $eq: userId,
          },
        },
      }
    );
    return result;
  }
};
