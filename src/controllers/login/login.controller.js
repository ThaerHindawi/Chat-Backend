const { OAuth2Client } = require("google-auth-library");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const moment = require("moment");
const jwt = require("jsonwebtoken");

const { emailVerification } = require("../../utils/emailVerification");

const OTPService = require("../../services/OTP.service");
const OTP = new OTPService();
const UserModel = require("../../models/User.model");

const User = require("../../services/User.service");
const AuthTokens = require("../../services/Token.service");

const users = new User();
const authTokens = new AuthTokens();
const genders = ["Male", "Female", "Other"];

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/* Login Route
========================================================= */
exports.login = async (req, res) => {
  const { email, password, fcmToken } = req.body;
  console.log("login");
  try {
    // we will cover the user authenticate method in the next section
    let data = await users.authenticate(email, password);
    console.log(data);
    if (null == data) {
      return res.status(400).send({
        error: "user_is_removed",
      });
    }
    // find if user is banned in this website
    /**@abstract
     * back to here
     *
     */

    if (data.user.status === 0) {
      return res.status(403).send({
        error: "this account is blocked",
      });
    }

    if (data.user.deleted) {
      return res.status(403).send({
        error: "this account has been deleted",
      });
    }

    // Update FCM token and IP if provided
    const updateData = {};
    if (fcmToken && fcmToken !== data.user.fcmToken) {
      updateData.fcmToken = fcmToken;
      updateData.$addToSet = { fcmTokens: fcmToken };
    }
    if (req.clientIP) {
      updateData.ip = req.clientIP;
    }
    if (Object.keys(updateData).length > 0) {
      await users.updateUser(data.user._id, updateData);
    }

    res.header("token", data.authToken);
    // res.header('token_type', data.authToken.type);

    const formatedBirthday = new Date(data.user.birthday);
    return res.send({
      id: data.user._id,
      username: data.user.username,
      email: data.user.email,
      gender: genders.indexOf(data.user.gender),
      birthday: `${formatedBirthday.getFullYear()}/${
        formatedBirthday.getMonth() + 1
      }/${formatedBirthday.getDate()}`,
      role: data.user.role,
      country: data.user.country,
      icon: data.user.icon,
      online: data.user.online,
      emailVerified: data.user.emailVerified || false,
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "invalid username or password",
    });
  }
};

/* Logout Route
========================================================= */
exports.logout = async (req, res) => {
  const {
    user,
    headers: { authorization: authToken },
  } = req;

  console.log("user, authToken");
  // we only want to attempt a logout if the user is
  // present in the req object, meaning it already
  // passed the authentication middleware. There is no reason
  // the authToken should be missing at this point, check anyway
  if (user && authToken) {
    // await  req.logout();

    await users.updateUser(user._id, {
      online: false,
    });
    await authTokens.deleteToken(authToken);
    // let sockets = io.of('/').sockets;
    // const arrSocket = Object.keys(sockets);
    // for (let i = 0; i < arrSocket.length; i++) {
    //   let socket = sockets[arrSocket[i]];
    //   console.log('socket.user:');
    //   if (socket.user) {
    //     console.log('socket.user._id.equals(loggedUser._id): ' + socket.user._id.equals(user._id));
    //     if (socket.user._id.equals(user._id)) {
    //       socket.disconnect();
    //     }
    //   }
    // }
    // req.user = null;
    return res.status(204).send();
  }

  // if the user missing, the user is not logged in, hence we
  // use status code 400 indicating a bad request was made
  // and send back a message
  return res.status(400).send({
    errors: [
      {
        message: "not authenticated",
      },
    ],
  });
};

exports.guestLogin = async (req, res) => {
  try {
    const username = req.body.username;
    const birthday = req.body.birthday;
    const status = 1;
    const role = "GUEST";

    // Validate birthday is provided
    if (!birthday) {
      return res.status(400).send({
        error: "Birthday is required",
      });
    }

    // Validate age is 18 or older
    const birthDate = new Date(birthday);
    if (isNaN(birthDate.getTime())) {
      return res.status(400).send({
        error: "Invalid birthday format",
      });
    }

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 18) {
      return res.status(400).send({
        error: "You must be at least 18 years old to use this service",
      });
    }

    let body = {
      username: username,
      status: status,
      role: role,
      gender: req.body.gender,
      birthday: birthday,
      country: req.body.country || req.clientCountry || "",
      fcmToken: req.body.fcmToken || "",
      fcmTokens: req.body.fcmToken ? [req.body.fcmToken] : [],
      ip: req.clientIP || "",
    };
    // body = await users.beforeCreate(body);
    let data = await users.createUser(body);
    // console.log(data);
    let auth = await users.authorize(data);

    res.header("token", auth.authToken);
    const formattedBirthday = new Date(auth.user.birthday);
    res.send({
      id: auth.user._id,
      username: auth.user.username,
      email: auth.user.email,
      gender: genders.indexOf(auth.user.gender),
      birthday: `${formattedBirthday.getFullYear()}/${
        formattedBirthday.getMonth() + 1
      }/${formattedBirthday.getDate()}`,
      role: auth.user.role,
      country: auth.user.country,
      icon: auth.user.icon,
      emailVerified: true,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Some error occurred while creating the users.",
    });
  }
};

exports.loginWithGoogle = async (req, res) => {
  const { idToken, gender, birthday, fcmToken } = req.body;

  if (!idToken) {
    return res.status(400).send({ error: "idToken is required" });
  }

  try {
    // Verify the Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: [
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_ANDROID_CLIENT_ID,
      ].filter(Boolean),
    });
    const payload = ticket.getPayload();
    const { email, name, picture, sub } = payload;

    if (!email) {
      return res.status(400).send({ error: "Google account has no email" });
    }

    // Check if user already exists
    const existingUser = await users.findUserByEmail(email);

    if (existingUser && existingUser._id) {
      // Existing user — login flow
      if (existingUser.status === 0) {
        return res.status(403).send({ error: "this account is blocked" });
      }

      if (existingUser.deleted) {
        return res.status(403).send({ error: "this account has been deleted" });
      }

      const updateData = {};
      if (fcmToken && fcmToken !== existingUser.fcmToken) {
        updateData.fcmToken = fcmToken;
        updateData.$addToSet = { fcmTokens: fcmToken };
      }
      if (req.clientIP) {
        updateData.ip = req.clientIP;
      }
      if (Object.keys(updateData).length > 0) {
        await users.updateUser(existingUser._id, updateData);
      }

      const auth = await users.authorize(existingUser);
      res.header("token", auth.authToken);

      const formatedBirthday = new Date(auth.user.birthday);
      return res.send({
        id: auth.user._id,
        username: auth.user.username,
        email: auth.user.email,
        gender: genders.indexOf(auth.user.gender),
        birthday: `${formatedBirthday.getFullYear()}/${
          formatedBirthday.getMonth() + 1
        }/${formatedBirthday.getDate()}`,
        role: auth.user.role,
        country: auth.user.country,
        icon: auth.user.icon,
        online: auth.user.online,
        emailVerified: auth.user.emailVerified || true,
      });
    }

    // New user — registration flow
    let parsedGender = parseInt(gender);
    if (isNaN(parsedGender) || parsedGender < 0 || parsedGender > 2) {
      parsedGender = 0;
    }

    const body = {
      username: name,
      email,
      emailVerified: true,
      gender: genders[parsedGender],
      birthday: birthday ? moment(birthday, "YYYY-MM-DD") : moment("2000-01-01", "YYYY-MM-DD"),
      status: 1,
      role: "USER",
      country: req.body.country || req.clientCountry || "",
      google: sub,
      fcmToken: fcmToken || "",
      fcmTokens: fcmToken ? [fcmToken] : [],
      ip: req.clientIP || "",
    };

    const newUser = await users.createUser(body);
    const auth = await users.authorize(newUser);

    // Download Google profile photo if available
    if (picture) {
      try {
        const userId = auth.user._id.toString();
        const fileName = `${Date.now()}_${name.split(" ").join("_")}.jpg`;
        const dirPath = path.join("./uploads/images", userId);
        const filePath = path.join(dirPath, fileName);

        await fs.promises.mkdir(dirPath, { recursive: true });

        const response = await axios({
          url: picture,
          responseType: "stream",
        });

        await new Promise((resolve, reject) => {
          response.data
            .pipe(fs.createWriteStream(filePath))
            .on("finish", resolve)
            .on("error", reject);
        });

        const iconPath = `/images/${userId}/${fileName}`;
        await users.updateUserImage(auth.user._id, iconPath);
        auth.user.icon = iconPath;
      } catch (photoErr) {
        console.log("Failed to download Google profile photo:", photoErr.message);
      }
    }

    res.header("token", auth.authToken);

    const formatedBirthday = new Date(auth.user.birthday);
    return res.send({
      id: auth.user._id,
      username: auth.user.username,
      email: auth.user.email,
      gender: genders.indexOf(auth.user.gender),
      birthday: `${formatedBirthday.getFullYear()}/${
        formatedBirthday.getMonth() + 1
      }/${formatedBirthday.getDate()}`,
      role: auth.user.role,
      country: auth.user.country,
      icon: auth.user.icon,
      online: auth.user.online,
      emailVerified: true,
    });
  } catch (err) {
    console.log(err);
    return res.status(401).send({
      error: "Invalid Google token",
    });
  }
};

exports.verifyEmail = async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).send({ error: "code is required" });
  }
  try {
    const otpRecord = await OTP.findOTP(code);
    if (!otpRecord) {
      return res.status(400).send({ error: "invalid or expired code" });
    }
    if (otpRecord.email !== req.user.email) {
      return res.status(400).send({ error: "code does not match your email" });
    }
    await UserModel.findByIdAndUpdate(req.user._id, { emailVerified: true });
    await OTP.deleteOTP(code);
    return res.send({ success: true });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "verification failed" });
  }
};

exports.resendVerificationEmail = async (req, res) => {
  try {
    if (!req.user.email) {
      return res.status(400).send({ error: "no email on this account" });
    }
    if (req.user.emailVerified) {
      return res.status(400).send({ error: "email already verified" });
    }
    await emailVerification(req.user.email, "verify");
    return res.send({ msg: "Verification email sent" });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ error: "failed to send verification email" });
  }
};

exports.forgotPassword = async (req, res) => {
  const email = req.body.email;
  const isUserFound = await users.findUserByEmail(email);
  if (isUserFound) {
    emailVerification(email, "reset").catch(console.error);
    return res.send({
      msg: "Please check your email for a message with your code. Your code is 6 numbers long.",
    });
  }
  res.status(400).send({
    error: "this email doesn't exists",
  });
};

exports.requestResetPassword = async (req, res) => {
  const code = req.body.code;
  console.log(code);
  try {
    const forgetPasswordInfo = await OTP.findOTP(code);
    if (forgetPasswordInfo) {
      let user = await users.findUserByEmail(forgetPasswordInfo.email);
      if (user) {
        const token = await authTokens.generateResetToken(user._id, code);
        res.send({
          resetToken: token,
        });
        await OTP.deleteOTP(code);
      }
    } else {
      res.status(400).send({
        error: "your cade is wrong your code is wrong please try again",
      });
    }
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "your cade is wrong your code is wrong please try again",
    });
  }
};

/* Reset Password Route
========================================================= */
exports.resetNewPassword = async (req, res) => {
  const resetToken = req.body.resetToken;
  const newPassword = req.body.newPassword;
  const confirmPassword = req.body.confirmPassword;
  try {
    const verified = jwt.verify(resetToken, process.env.JWT_SECRET);
    console.log(verified);
    if (verified.id) {
      if (newPassword !== confirmPassword) {
        return res.status(400).send({
          error:
            "You must enter the the new password and confirm password an must be equals",
        });
      }

      await users.resetPassword(verified.id, newPassword);
      console.log(verified.id);
      // if (updatedPassword) {
      return res.send({
        success: "You have reset your password",
      });
    }
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error:
        "You must enter the the new password and confirm password an must be equals",
    });
  }
};
