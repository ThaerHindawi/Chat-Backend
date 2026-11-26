const jwt = require("jsonwebtoken");

const AuthTokens = require("../../models/Token.model");
const UserService = require("../../services/User.service");

const userService = new UserService();

/**
 * Authorization Required middleware.
 */
exports.isAuthorized = async function (req, res, next) {
  // console.log(req.body);
  // look for an authorization header or auth_token in the cookies
  if (!req.headers.authorization) {
    return res.status(401).send({
      message: "User Not Authenticated",
    });
  }

  const token =
    req.cookies?.token ||
    req.headers.authorization ||
    req.session?.authorization;

  // if a token is found we will try to find it's associated user
  // If there is one, we attach it to the req object so any
  // following middleware or routing logic will have access to
  // the authenticated user.
  if (token) {
    // look for an auth token that matches the cookie or header
    // const authToken = await AuthTokens.findOne({
    //   $and: [
    //     {
    //       token: token,
    //     },
    //     {
    //       status: 1,
    //     },
    //   ],
    // }).populate("userId");
    try {
      const tokens = token.split(' ');
      const decoded = jwt.verify(tokens[1], process.env.JWT_SECRET);
      const user = await userService.findUserById(decoded._id);
      // if there is an auth token found, we attach it's associated
      // user to the req object so we can use it in our routes
      if (user) {
        req.user = user;
      } else {
        return res.status(401).send({
          message: "User Not Authenticated",
        });
      }
    } catch (err) {
      console.error(err);
      return res.status(401).send({
        message: "User Not Authenticated",
      });
    }
  }
  next();
};

/**
 * Reset Auth middleware.
 */
exports.resetAuth = async function (req, res, next) {
  const token =
    req.cookies.reset_token ||
    req.headers.reset_token ||
    req.session.reset_token;

  if (token) {
    // look for an auth token that matches the cookie or header
    const authToken = await AuthTokens.findOne({
      $and: [
        {
          token: token,
        },
        {
          status: 1,
        },
        {
          type: "reset",
        },
      ],
    }).populate("userId");

    // if there is an auth token found, we attach it's associated
    // user to the req object so we can use it in our routes
    if (authToken) {
      req.user = authToken.userId;
    }
  }
  next();
};
