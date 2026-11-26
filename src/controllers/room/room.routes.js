const express = require('express');
const validate = require('express-validation');


const router = express.Router();
const roomController = require("./room.controller");

const {
    isAuthorized
} = require('../../middleware/auth/passport.auth');

const blockedUser = require('../../middleware/blockedUser');

const accessControl = require('../../middleware/accessLevelsAPI');
const upload = require('../../middleware/fileUploads');


// add Room
router.post("/addRoom", isAuthorized, blockedUser, accessControl.superAdmin, upload("rooms/icons").single('icon'), roomController.addRoom);

// view rooms
router.get("/", roomController.viewRooms);

// remove room
router.delete("/removeRoom/:roomId", isAuthorized, blockedUser, accessControl.superAdmin, roomController.removeRoom);

// edit room settings
router.put("/editRoom/:roomId", isAuthorized, blockedUser, accessControl.admin, upload("rooms/icons").single('icon'), roomController.editRoom);

// find room login into room with password if private
router.post('/login', isAuthorized, blockedUser, roomController.findRoom);

// get room by sling
router.get('/room/:sling', roomController.getRoom);

// get room by id
router.get('/roomId/:id', roomController.getRoomById);

// find room messages
router.get('/messages/:sling', roomController.findMessages);

// find room messages by id
router.get('/messages/id/:id', roomController.findMessagesById);

// find ads text
router.get('/roomId/:roomId/ads-text', isAuthorized, blockedUser, roomController.findAdsText);

// find greeting text
router.get('/roomId/:roomId/greeting', isAuthorized, blockedUser, roomController.findGreetingText);

// find room participants
router.get('/roomId/:roomId/users', isAuthorized, blockedUser, roomController.findRoomParticipants); 

// remove messages from room
router.delete('/remove/messages/:roomId', isAuthorized, accessControl.superAdmin, roomController.removeMessages);

module.exports = router;