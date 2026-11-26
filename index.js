const express = require("express");
const session = require("express-session");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");
const multer = require("multer");
const authenticateAPIKey = require("./src/middleware/authenticateAPIKey");

// Setting up multer
const upload = multer({
  dest: path.join(__dirname, "uploads"),
});

//Setting-up express app
const app = express();

const dotenv = require("dotenv").config();
const server = require("http").Server(app);
const io = require("socket.io")(server, {
  cors: {
    // origin: ['http://localhost:4000', 'http://localhost:3001'],
    methods: "*",
    optionsSuccessStatus: 200,
    credentials: true,
  },
});
require("./src/utils/sockets.utils").initIO(io);
require("./src/utils/peerToPeerCall");

app.use("/api/v1", express.static(__dirname + "/uploads"));
app.use("/api/v1", express.static(__dirname + "/public"));

app.use(
  express.json({
    limit: "50mb",
  })
);
app.use(
  express.urlencoded({
    limit: "50mb",
    extended: true,
  })
);
app.use(
  express.text({
    type: "application/text-enriched",
    limit: "100mb",
  })
);
app.use(
  express.raw({
    limit: "100mb",
  })
);

//Setting-up session and authentication
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: true,
    saveUninitialized: true,
    cookie: {
      maxAge: 60000000000,
    },
  })
);

app.use(
  cors({
    // origin: [
    //   "https://xn--ogbb9b5b.com",
    //   "https://www.xn--ogbb9b5b.com",
    //   "https://api.xn--ogbb9b5b.com",
    //   "https://admin.xn--ogbb9b5b.com",
    //   "https://mot3a.vps.webdock.cloud",
    // ],
    // origin: ["http://localhost:5173", "http://localhost:4000"],
    // origin: [],
    origin: true,
    methods: "*",
    optionsSuccessStatus: 200,
    credentials: true,
    exposedHeaders: "token",
  })
);

// This will help us to get the ip of the user behind nginx
app.set("trust proxy", true);

// only application with key can access this API
app.use(authenticateAPIKey);

// Global IP logger for authenticated users (runs on all routes, only logs when user is authenticated)
const ipLogger = require("./src/middleware/ipLogger");
app.use(ipLogger);

const apiRoutes = require("./src/controllers/index.routes");
app.use("/api/v1", apiRoutes);

module.exports = server;
