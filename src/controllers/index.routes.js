const express = require('express');
const router = express.Router();
// const authenticateAPIKey = require('../middleware/authenticateAPIKey');
// const blockedUser = require('../middleware/blockedUser');
// Require routes for API version 1
const user = require('./user/user.routes');
const login = require('./login/login.routes');
const room = require('./room/room.routes');
const info = require('./home/info.routes');
const pageSEO = require('./home/pageSEO.routes');
const chat = require('./chat/chat.routes');
const notification = require('./notification/notification.routes');
const confession = require('./confession/confession.routes');
const call = require('./call/call.routes');
const callPermission = require('./call-permission/callPermission.routes');

// router.use(authenticateAPIKey);

// router.use(blockedUser);

// Routes for API version 1
router.use('/users', user);
router.use('/login', login);
router.use('/rooms', room);
router.use('/info', info);
router.use('/page-info', pageSEO);
router.use('/chat', chat);
router.use('/notifications', notification);
router.use('/confessions', confession);
router.use('/calls', call);
router.use('/call-permissions', callPermission);

module.exports = router;