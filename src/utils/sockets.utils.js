const jwt = require("jsonwebtoken");
let IO;
const ChatRoom = require("../services/ChatRoom.service");
const chatRoom = new ChatRoom();
const DirectChat = require("../services/DirectChat.service");
const directChatMessages = new DirectChat();
const User = require("../services/User.service");
const users = new User();
const Contact = require("../services/Contact.service");
const contacts = new Contact();
const Room = require("../services/Room.service");
const rooms = new Room();
const Confession = require("../services/Confession.service");
const confessionService = new Confession();
const moment = require("moment");
const fs = require("fs/promises");
const path = require("path");
const R2Service = require("../services/R2.service");

const onlineUsers = new Map();
const userSocketCount = new Map(); // Track number of sockets per user
const r2Service = new R2Service();

async function isAuthorized(socket, token) {
  if (token) {
    try {
      const tokens = token.split(" ");
      const decoded = jwt.verify(tokens[1], process.env.JWT_SECRET);
      const user = await users.updateUser(decoded._id, {
        online: true,
      });

      if (decoded) {
        socket.user = user;
        console.log("///////////////");
        if (socket.user) {
          console.log(`user ${socket.user.username} online`);
        }
        console.log("///////////////");
      } else {
        socket.emit({
          error: "User Not Authenticated",
        });
      }
    } catch (err) {
      console.error(err);
      socket.emit({
        error: "User Not Authenticated",
      });
    }
  }
}

module.exports = {
  initIO: (io) => {
    IO = io;
    // Listen on connections
    io.on("connection", (socket) => {
      console.log("user connected");

      // Listen on join server event
      socket.on("join", async (params) => {
        // console.log(params);
        await isAuthorized(socket, params.token);
        if (socket.user) {
          console.log("user join server");
          // Join room by room id
          socket.join(socket.user.id);

          // Only increment count if this socket hasn't already joined
          // (prevents double counting if join is called multiple times on same socket)
          if (!socket.userId) {
            socket.userId = socket.user.id;

            // Track socket count per user
            const currentCount = userSocketCount.get(socket.user.id) || 0;
            userSocketCount.set(socket.user.id, currentCount + 1);

            // Only emit newOnlineUser if this is the first socket for this user
            if (currentCount === 0) {
              io.emit("newOnlineUser", socket.user);
            }
          }

          // Update lastSeen
          await users.updateLastSeen(socket.user.id);

          onlineUsers.set(socket.user.id, socket.user);
          socket.emit("onlineUsers", Array.from(onlineUsers.values()));
        }
      });

      // Listen on join Unauthenticated Room event
      socket.on("joinUnauthenticatedRoom", async (params) => {
        console.log(`user ${socket.user?.username} join room`);
        if (params.roomId) {
          // Join room by room id
          socket.join(params.roomId);
          // console.log("socket.rooms: " + Object.keys(socket.rooms));
        }
      });

      // Listen on join event
      socket.on("joinRoom", async (params) => {
        // console.log(params);
        console.log(`user ${socket.user?.username} join room`);
        await isAuthorized(socket, params.token);
        if (params.roomId) {
          // Join room by room id
          try {
            let roomInfo = await rooms.findRoomById(params.roomId);
            socket.join(roomInfo.id);
          } catch (err) {
            console.log(err);
          }

          // console.log("socket.rooms: " + [...socket.rooms]);
          // console.log(params.room)
          // const isParticipantExists = await rooms.findParticipant(
          //   params.roomId,
          //   socket.user._id
          // );
          // console.log(
          //   "isParticipantExists.participants[0]: " +
          //     isParticipantExists.participants[0]
          // );
          // if (!isParticipantExists.participants[0]) {
          // if (roomInfo.greeting) {
          //   const attachmentType = "greeting";
          //   const messageInfo = await chatRoom.createChatRoom({
          //     roomId: params.roomId,
          //     // body: roomInfo.greeting,
          //     senderId: socket.user._id,
          //     attachmentType: attachmentType,
          //     text: roomInfo.greeting,
          //   });

          //   socket.emit("newRoomMessage", {
          //     id: messageInfo._id,
          //     roomId: messageInfo.roomId,
          //     body: messageInfo.body,
          //     senderId: messageInfo.senderId,
          //     senderName: messageInfo.senderName,
          //     createdAt: moment(messageInfo.createdAt, "DD-MM-YYYY hh:mm:ss"),
          //     attachmentType: messageInfo.attachmentType,
          //     text: messageInfo.text,
          //     icon: messageInfo.icon,
          //   });
          // }
          // console.log(io.sockets.sockets.get(io.sockets.adapter.rooms.get(params.roomId).values().next().value).user.id)
          // }
        }
      });

      // join private to make direct messaging
      socket.on("joinPrivate", async (params) => {
        let privateId;
        let receiverId = params.receiverId;
        await isAuthorized(socket, params.token);
        if (receiverId && socket.user && socket.user.id) {
          if (receiverId > socket.user.id) {
            privateId = `${receiverId}&${socket.user.id}`;
            // io.to(`${receiverId}&${socket.user.id}`).emit('new massage', body);
          } else {
            privateId = `${socket.user.id}&${receiverId}`;
          }
          if (privateId) {
            // join private messaging by private Id
            // private Id is combination between socket.user.id and receiverId
            socket.join(privateId);
            console.log(
              `user ${socket.user.username} join private chat: ${privateId}`
            );
            // emit privateId to frontend to use it there
            // io.to(privateId).emit('privateId', privateId);
          }
        }
      });

      // Listen on roomMessage event
      // roomMessage event will triggered in rooms
      socket.on("roomMessage", async (message) => {
        console.log(`room message from user ${socket.user?.username}`);
        //  message = JSON.parse(message);
        // console.log(message.roomId);
        try {
          await isAuthorized(socket, message.token);
          const senderInfo = await users.findUserById(message.senderId);
          if (!senderInfo) {
            return;
          }

          // Check if room is admin-only and user is not admin/super admin
          const roomInfo = await rooms.findRoomById(message.roomId);
          if (roomInfo && roomInfo.adminOnly) {
            if (
              senderInfo.role !== "ADMIN" &&
              senderInfo.role !== "SUPER_ADMIN"
            ) {
              socket.emit("newRoomMessage", {
                error: "Only admins can post in this room",
              });
              return;
            }
          }
          // console.log(senderInfo.icon);

          let attachmentType = "text";
          if (message.attachmentType) {
            attachmentType = message.attachmentType;
          }

          socket.join(message.roomId);
          if (message.text[0] === "@" && message.mentionedId) {
            const mentionedUser = await users.findUserById(message.mentionedId);
          }

          if (message.text) {
            // save message in database
            let messageInfo = await chatRoom
              .createChatRoom({
                roomId: message.roomId,
                body: message.body,
                sender: message.senderId,
                attachmentType: attachmentType,
                text: message.text || "",
                reply: message.reply,
              })
              .catch(() => console.error("Error creating room message"));
            messageInfo = await messageInfo.populate("sender");
            messageInfo = await messageInfo.populate("reply");

            // send message to the other user using roomId
            // other user will be listen on event newMessage
            io.to(message.roomId).emit("newRoomMessage", messageInfo);
            // console.log("message.roomId: " + message.roomId);
          } else {
            // on error
            socket.emit("newRoomMessage", {
              error: "body of the message is null",
            });
          }
        } catch (err) {
          console.error("Error in roomMessage event:", err);
        }
      });

      // Listen on Private Message event
      // when user sent message in private it will hit this event
      socket.on("privateMessage", async (message) => {
        let privateId;
        await isAuthorized(socket, message.token);
        if (message.receiverId > socket.user.id) {
          privateId = `${message.receiverId}&${socket.user.id}`;
          // io.to(`${receiverId}&${senderId}`).emit('new massage', body);
        } else {
          privateId = `${socket.user.id}&${message.receiverId}`;
        }
        // message = JSON.parse(message);
        let attachmentType = "text";
        if (message.attachmentType) {
          attachmentType = message.attachmentType;
        }
        if (message.text) {
          // add new contact to the contactList in the user
          const receiverInfo = await users.findUserById(message.receiverId);
          await contacts.addToContactList(socket.user.id, receiverInfo._id);
          // save message in database
          let messageInfo = await directChatMessages
            .createDirectChat({
              body: message.body,
              sender: socket.user._id,
              receiver: receiverInfo._id,
              attachmentType: attachmentType,
              text: message.text,
              reply: message.reply,
            })
            .catch(console.error);
          await contacts.addUnreadMessage(
            receiverInfo._id,
            socket.user._id,
            messageInfo._id
          );
          await contacts.addLastMessage(
            socket.user._id,
            receiverInfo._id,
            messageInfo._id
          );
          messageInfo = await messageInfo.populate("sender");
          messageInfo = await messageInfo.populate("receiver");
          messageInfo = await messageInfo.populate("reply");
          // send message to the other user using privateId
          // other user will be listen on event newPrivateMessage
          // console.log(messageInfo);
          io.to(privateId).emit("newPrivateMessage", messageInfo);
          io.to(receiverInfo.id).emit("notification", {
            id: messageInfo.sender.id,
            data: `New Message from ${messageInfo.sender.username}`,
          });
          // console.log(io.sockets.sockets.get(io.sockets.adapter.rooms.get(privateId).values().next().value))
          // console.log(io.sockets.adapter.rooms);
        } else {
          // on error
          io.to(privateId).emit({
            error: "body of the message is null",
          });
        }
      });

      socket.on("message-seen", async (message) => {
        let privateId;
        await isAuthorized(socket, message.token);
        if (message.receiverId > socket.user.id) {
          privateId = `${message.receiverId}&${socket.user.id}`;
          // io.to(`${receiverId}&${senderId}`).emit('new massage', body);
        } else {
          privateId = `${socket.user.id}&${message.receiverId}`;
        }
        // message = JSON.parse(message);

        if (message.text) {
          // set unread message to read
          await contacts.setUnreadMessage(socket.user._id, message.receiverId, 0);

          socket.to(privateId).emit("message-seen", {
            receiver: {
              id: message.receiverId,
            },
          });
        } else {
          // on error
          io.to(privateId).emit({
            error: "body of the message is null",
          });
        }
      });

      socket.on("block", async (message) => {
        let privateId;
        await isAuthorized(socket, message.token);
        if (message.receiverId > socket.user.id) {
          privateId = `${message.receiverId}&${socket.user.id}`;
          // io.to(`${receiverId}&${senderId}`).emit('new massage', body);
        } else {
          privateId = `${socket.user.id}&${message.receiverId}`;
        }

        await users.blockUser(socket.user.id, message.receiverId);

        io.to(privateId).emit("block", {
          sender: {
            id: socket.user.id,
          },
          receiver: {
            id: message.receiverId,
          },
        });
      });

      socket.on("banUser", async (message) => {
        await isAuthorized(socket, message.token);
        await users.banUser(message.userId);

        io.to(message.userId).emit("banned", {
          id: message.userId,
          data: "You have been banned for inappropriate use of service",
        });
      });

      socket.on("deleteUser", async (message) => {
        await isAuthorized(socket, message.token);
        const userId = message.userId;
        try {
          const findMessagesByUserId = await chatRoom.findMessagesByUserId(
            userId
          );
          for (let i = 0; i < findMessagesByUserId.length; i++) {
            const removedMessage = await chatRoom.removeMessage(
              findMessagesByUserId[i].id
            );
            if (removedMessage.body) {
              const bodyStr = String(removedMessage.body);
              // Legacy local files
              if (
                bodyStr.startsWith("files/") ||
                bodyStr.startsWith("/files/")
              ) {
                const localPath = bodyStr.startsWith("/")
                  ? bodyStr.slice(1)
                  : bodyStr;
                const imagePath = path.join(
                  __dirname,
                  `../../uploads/${localPath}`
                );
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
          }

          const findAllDirectUserMessages =
            await directChatMessages.findAllDirectUserMessages(userId);

          for (let i = 0; i < findAllDirectUserMessages.length; i++) {
            const removedMessage = await directChatMessages.removeMessage(
              findAllDirectUserMessages[i].id
            );
            if (removedMessage.body) {
              const bodyStr = String(removedMessage.body);
              if (
                bodyStr.startsWith("files/") ||
                bodyStr.startsWith("/files/")
              ) {
                const localPath = bodyStr.startsWith("/")
                  ? bodyStr.slice(1)
                  : bodyStr;
                const imagePath = path.join(
                  __dirname,
                  `../../uploads/${localPath}`
                );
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
          }

          // Delete all user's confessions and their photos
          const userConfessions = await confessionService.findConfessionsByAuthorWithPhotos(userId);
          for (const confession of userConfessions) {
            if (confession.photo) {
              try {
                const confessionImagePath = path.join(__dirname, `../../uploads${confession.photo}`);
                await fs.unlink(confessionImagePath);
              } catch (e) {}
            }
          }
          await confessionService.deleteConfessionsByAuthor(userId);

          const deletedUser = await users.deleteUser(userId);
          if (deletedUser) {
            const contactEntries = await contacts.findContactsByOwner(userId);
            for (const entry of contactEntries) {
              await users.removeBlock(entry.user, deletedUser._id);
            }
            await contacts.deleteAllForUser(userId);
            await fs.rm(
              path.join(__dirname, `../../uploads/files/${deletedUser._id}`),
              {
                recursive: true,
                force: true,
              }
            );
            onlineUsers.delete(deletedUser.id);
            io.to(userId).emit("deletedUser", {
              id: userId,
              data: "User was deleted successfully!",
            });
          } else {
            io.to(userId).emit("deletedUser", {
              id: userId,
              data: `Cannot delete users with id=${userId}. Maybe users was not found!`,
            });
          }
        } catch (err) {
          console.log(err);
        }
      });

      // =====================
      // VIDEO CALL SIGNALING
      // =====================

      // Initiate a call (alternative to REST endpoint)
      socket.on("initiateCall", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { receiverId, callType } = data;
          if (!receiverId) return;

          // Check call permission
          const CallPermissionService = require("../services/CallPermission.service");
          const callPermissions = new CallPermissionService();
          const hasPermission = await callPermissions.checkPermission(
            socket.user._id,
            receiverId
          );

          if (!hasPermission) {
            socket.emit("callError", {
              error: "Call permission required",
              code: "PERMISSION_REQUIRED"
            });
            return;
          }

          // Notify receiver of incoming call
          io.to(receiverId).emit("incomingCall", {
            callerId: socket.user._id,
            callerName: socket.user.username,
            callerIcon: socket.user.icon,
            callType: callType || "video",
          });

          console.log(`Call initiated: ${socket.user.username} -> ${receiverId}`);
        } catch (err) {
          console.error("Error in initiateCall:", err);
        }
      });

      // Accept a call
      socket.on("acceptCall", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { callerId } = data;
          if (!callerId) return;

          // Notify caller that call was accepted
          io.to(callerId).emit("callAccepted", {
            receiverId: socket.user._id,
            receiverName: socket.user.username,
          });

          console.log(`Call accepted: ${socket.user.username} accepted call from ${callerId}`);
        } catch (err) {
          console.error("Error in acceptCall:", err);
        }
      });

      // Reject a call
      socket.on("rejectCall", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { callerId, reason } = data;
          if (!callerId) return;

          // Notify caller that call was rejected
          io.to(callerId).emit("callRejected", {
            receiverId: socket.user._id,
            receiverName: socket.user.username,
            reason: reason || "declined",
          });

          console.log(`Call rejected: ${socket.user.username} rejected call from ${callerId}`);
        } catch (err) {
          console.error("Error in rejectCall:", err);
        }
      });

      // End an ongoing call
      socket.on("endCall", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { participantId, reason } = data;
          if (!participantId) return;

          // Notify other participant
          io.to(participantId).emit("callEnded", {
            userId: socket.user._id,
            reason: reason || "ended",
          });

          console.log(`Call ended: ${socket.user.username} ended call with ${participantId}`);
        } catch (err) {
          console.error("Error in endCall:", err);
        }
      });

      // Call busy (user is already in a call)
      socket.on("callBusy", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { callerId } = data;
          if (!callerId) return;

          io.to(callerId).emit("callBusy", {
            receiverId: socket.user._id,
          });
        } catch (err) {
          console.error("Error in callBusy:", err);
        }
      });

      // Call timeout (no answer)
      socket.on("callTimeout", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { receiverId } = data;
          if (!receiverId) return;

          io.to(receiverId).emit("callMissed", {
            callerId: socket.user._id,
            callerName: socket.user.username,
          });
        } catch (err) {
          console.error("Error in callTimeout:", err);
        }
      });

      // =====================
      // CALL PERMISSION SIGNALING
      // =====================

      // Send call permission request
      socket.on("sendCallPermissionRequest", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { targetId } = data;
          if (!targetId) return;

          const CallPermissionService = require("../services/CallPermission.service");
          const callPermissions = new CallPermissionService();

          const permission = await callPermissions.sendRequest(
            socket.user._id,
            targetId
          );

          // Notify target
          io.to(targetId).emit("callPermissionRequest", {
            permissionId: permission._id,
            requester: {
              id: socket.user._id,
              username: socket.user.username,
              icon: socket.user.icon
            }
          });

          // Confirm to sender
          socket.emit("callPermissionRequestSent", {
            permissionId: permission._id,
            targetId: targetId
          });

          console.log(`Call permission request: ${socket.user.username} -> ${targetId}`);
        } catch (err) {
          socket.emit("callPermissionError", { error: err.message });
          console.error("Error in sendCallPermissionRequest:", err);
        }
      });

      // Accept call permission request
      socket.on("acceptCallPermission", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { permissionId } = data;
          if (!permissionId) return;

          const CallPermissionService = require("../services/CallPermission.service");
          const callPermissions = new CallPermissionService();

          const permission = await callPermissions.acceptRequest(
            permissionId,
            socket.user._id
          );

          // Notify requester
          io.to(permission.requester._id.toString()).emit("callPermissionAccepted", {
            permissionId: permission._id,
            acceptedBy: {
              id: socket.user._id,
              username: socket.user.username,
              icon: socket.user.icon
            }
          });

          console.log(`Call permission accepted: ${socket.user.username} accepted from ${permission.requester.username}`);
        } catch (err) {
          socket.emit("callPermissionError", { error: err.message });
          console.error("Error in acceptCallPermission:", err);
        }
      });

      // Reject call permission request
      socket.on("rejectCallPermission", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { permissionId } = data;
          if (!permissionId) return;

          const CallPermissionService = require("../services/CallPermission.service");
          const callPermissions = new CallPermissionService();

          const permission = await callPermissions.findById(permissionId);
          if (!permission) {
            socket.emit("callPermissionError", { error: "Permission not found" });
            return;
          }

          await callPermissions.rejectRequest(permissionId, socket.user._id);

          // Notify requester
          io.to(permission.requester._id.toString()).emit("callPermissionRejected", {
            permissionId: permissionId,
            rejectedBy: {
              id: socket.user._id,
              username: socket.user.username
            }
          });

          console.log(`Call permission rejected: ${socket.user.username}`);
        } catch (err) {
          socket.emit("callPermissionError", { error: err.message });
          console.error("Error in rejectCallPermission:", err);
        }
      });

      // Revoke call permission
      socket.on("revokeCallPermission", async (data) => {
        try {
          await isAuthorized(socket, data.token);
          if (!socket.user) return;

          const { userId } = data;
          if (!userId) return;

          const CallPermissionService = require("../services/CallPermission.service");
          const callPermissions = new CallPermissionService();

          await callPermissions.revokePermission(socket.user._id, userId);

          // Notify the other user
          io.to(userId).emit("callPermissionRevoked", {
            revokedBy: {
              id: socket.user._id,
              username: socket.user.username
            }
          });

          console.log(`Call permission revoked: ${socket.user.username} revoked permission with ${userId}`);
        } catch (err) {
          socket.emit("callPermissionError", { error: err.message });
          console.error("Error in revokeCallPermission:", err);
        }
      });

      socket.on("disconnect", async () => {
        try {
          const userId = socket.userId;
          if (userId) {
            const currentCount = userSocketCount.get(userId) || 1;

            if (currentCount <= 1) {
              // Last socket for this user - mark offline
              userSocketCount.delete(userId);
              onlineUsers.delete(userId);
              await users.updateUser(userId, { online: false });
              io.emit("offlineUser", { id: userId });
              console.log(
                `User ${userId} is now offline (last socket disconnected)`
              );
            } else {
              // Still has other sockets connected
              userSocketCount.set(userId, currentCount - 1);
              console.log(
                `User ${userId} disconnected one socket, ${
                  currentCount - 1
                } remaining`
              );
            }
          }
        } catch (err) {
          console.error("Error in disconnect handler:", err);
        }
      });

      // Heartbeat - client sends ping to keep connection alive
      socket.on("heartbeat", async () => {
        try {
          if (socket.userId) {
            await users.updateLastSeen(socket.userId);
            // socket.emit("heartbeat-ack");
          }
        } catch (err) {
          console.error("Error in heartbeat:", err);
        }
      });
    });

    // Periodic cleanup - mark inactive users as offline (runs every 5 minutes)
    setInterval(async () => {
      try {
        const offlineUserIds = await users.markInactiveUsersOffline(10); // 10 minutes inactivity

        // Remove from maps and notify clients
        for (const userId of offlineUserIds) {
          onlineUsers.delete(userId);
          userSocketCount.delete(userId);
          io.emit("offlineUser", { id: userId });
        }

        if (offlineUserIds.length > 0) {
          console.log(
            `Cleanup: marked ${offlineUserIds.length} inactive users offline`
          );
        }
      } catch (err) {
        console.error("Cleanup interval error:", err);
      }
    }, 5 * 60 * 1000);
  },

  // get IO to use it in other places
  getIO: () => {
    return IO;
  },
};
