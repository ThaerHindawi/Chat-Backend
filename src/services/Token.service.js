const jwt = require("jsonwebtoken");
const moment = require("moment");
const AuthTokenModel = require("../models/Token.model");
module.exports = class TokenService {
  constructor() {}
  // generates a random token and
  // associates it with a user
  async generate(UserId) {
    if (!UserId) {
      throw new Error("AuthToken requires a user ID");
    }

    // let auth = await AuthTokenModel.findOne({
    //     userId: UserId
    // });

    var token = jwt.sign(
      {
        _id: UserId,
        exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 30),
      },
      process.env.JWT_SECRET
    );
    return "Bearer " + token;
    // if (auth) {
    //     await AuthTokenModel.findOneAndUpdate({
    //         $and: [{
    //             userId: UserId
    //         }, {
    //             type: 'login'
    //         }, {
    //             status: 1
    //         }]
    //     }, {
    //         $set: {
    //             status: 0,
    //             expiresAt: moment()
    //         }
    //     });
    // }
    // return AuthTokenModel.create({
    //     token: token,
    //     type: 'login',
    //     userId: UserId
    // })
  }

  // generates a random reset token to reset password
  async generateResetToken(UserId, code = null) {
    if (!UserId) {
      throw new Error("AuthToken requires a user ID");
    }
    let token;
    if (code) {
      token = jwt.sign(
        {
          id: UserId,
          type: "reset",
          code: code,
        },
        process.env.JWT_SECRET,
        {
          algorithm: "HS256",
          expiresIn: process.env.reset_token_life + "s",
        }
      );
    } else {
      token = jwt.sign(
        {
          id: UserId,
          type: "reset",
        },
        process.env.JWT_SECRET,
        {
          algorithm: "HS256",
          expiresIn: process.env.reset_token_life + "s",
        }
      );
    }

    return token;
  }

  // delete token
  async deleteToken(authToken) {
    const result = await AuthTokenModel.findOneAndUpdate(
      {
        token: authToken,
      },
      {
        $set: {
          status: 0,
          expiresAt: moment(),
        },
      }
    );
    return result;
  }

  // find token
  async findToken(token, type, status = 1) {
    const result = await AuthTokenModel.findOneAndUpdate(
      {
        $and: [
          {
            token: token,
          },
          {
            status: status,
          },
          {
            type: type,
          },
        ],
      },
      {
        $set: {
          status: status,
          expiresAt: moment(),
        },
      }
    ).populate("userId");
    return result;
  }

  // delete token
  async deleteTokenByUserId(userId) {
    const result = await AuthTokenModel.updateMany(
      {
        userId: userId,
        status: 1,
      },
      {
        $set: {
          status: 0,
          expiresAt: moment(),
        },
      }
    );
    return result;
  }
};
