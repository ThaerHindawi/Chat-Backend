const fs = require("fs");
const ChatRoom = require("../services/ChatRoom.service");
const chatRoom = new ChatRoom();
const DirectChat = require("../services/DirectChat.service");
const directChat = new DirectChat();
const User = require("../services/User.service");
const users = new User();
const Room = require("../services/Room.service");
const rooms = new Room();
const { getIO } = require("./sockets.utils");

let usersInfo = {};

const io = getIO().of("/calls");

io.on("connection", (socket) => {
  console.log("user connected peerToPeerCall");

  //Triggered when a peer hits the join room button.
  socket.on("connects", function (roomName) {
    console.log("connects");
    socket.emit("connects", {
      connect: "", 
    }); 
  });

  //Triggered when a peer hits the join room button.
  socket.on("join", function (roomName) {
    console.log("join");
    let rooms = io.adapter.rooms;
    console.log(roomName);
    console.log(rooms);
    console.log("rooms");
    console.log(rooms.get(roomName));
    let room = rooms.get(roomName);

    //room == undefined when no such room exists.
    if (room == undefined) {
      console.log("created room");
      socket.join(roomName);
      socket.emit("created");
    } else if (room.size == 1) {
      console.log("room.size", room.size);

      //room.size == 1 when one person is inside the room.
      socket.join(roomName);
      socket.emit("joined");
    } else {
      //when there are already two people inside the room.
      socket.emit("full");
    }
    console.log(rooms);
  });

  //Triggered when the person who joined the room is ready to communicate.
  socket.on("ready", function (roomName) {
    console.log("ready");

    socket.broadcast.to(roomName).emit("ready"); //Informs the other peer in the room.
  });

  //Triggered when server gets an icecandidate from a peer in the room.

  socket.on("candidate", function (candidate, roomName) {
    console.log("candidate");
    socket.broadcast.to(roomName).emit("candidate", candidate); //Sends Candidate to the other peer in the room.
  });

  //Triggered when server gets an offer from a peer in the room.

  socket.on("offer", function (offer, roomName) {
    console.log("offer");

    socket.broadcast.to(roomName).emit("offer", offer); //Sends Offer to the other peer in the room.
  });

  //Triggered when server gets an answer from a peer in the room.

  socket.on("answer", function (answer, roomName) {
    console.log("answer");
    socket.broadcast.to(roomName).emit("answer", answer); //Sends Answer to the other peer in the room.
  });

  socket.on("camera switched", function (isFacingMode, roomName) {
    console.log(`camera switched roomName: ${roomName}: isFacingMode`);
    socket.broadcast.to(roomName).emit("peer switch camera", isFacingMode); //Sends Facing Mode to the other peer in the room.
  });

  socket.on("disconnect", (socket) => {
    console.log(`client disconnected`);
  });
});
