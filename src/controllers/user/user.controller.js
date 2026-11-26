const moment = require("moment");
const fs = require("fs/promises");
const path = require("path");
const UserService = require("../../services/User.service");
const OTPEmailInfoService = require("../../services/OTPEmailInfo.service");
const ChatRoomService = require("../../services/ChatRoom.service");
const DirectChatService = require("../../services/DirectChat.service");
const R2Service = require("../../services/R2.service");
const ConfessionService = require("../../services/Confession.service");
const CallPermissionService = require("../../services/CallPermission.service");
const BannedIPService = require("../../services/BannedIP.service");
const UserIPLogService = require("../../services/UserIPLog.service");
const EncryptionService = require("../../services/Encryption.service");

const ContactService = require("../../services/Contact.service");
const users = new UserService();
const contacts = new ContactService();
const callPermissionService = new CallPermissionService();
const OTPEmailInfo = new OTPEmailInfoService();
const chatRoomService = new ChatRoomService();
const directChatService = new DirectChatService();
const r2Service = new R2Service();
const confessionService = new ConfessionService();
const bannedIPService = new BannedIPService();
const userIPLogService = new UserIPLogService();
const encryptionService = new EncryptionService();

const { emailVerification } = require("../../utils/emailVerification");
const limitAndSkipValidation = require("../../utils/limitAndSkipValidation");

const genders = ["Male", "Female", "Other"];

// Shared cleanup logic for deleting all user data (messages, confessions, files, etc.)
async function cleanupUserData(userId) {
  // Delete all ChatRoom messages + file cleanup
  const findMessagesByUserId = await chatRoomService.findMessagesByUserId(userId);
  for (let i = 0; i < findMessagesByUserId.length; i++) {
    const removedMessage = await chatRoomService.removeMessage(findMessagesByUserId[i].id);
    if (removedMessage.body) {
      const bodyStr = String(removedMessage.body);
      if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
        const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
        const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
        try { await fs.unlink(imagePath); } catch (e) {}
      }
      const publicBase = r2Service.publicBaseUrl;
      let r2Key = null;
      if (publicBase && bodyStr.startsWith(publicBase)) {
        r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
      } else if (
        !bodyStr.startsWith("files/") && !bodyStr.startsWith("/files/") &&
        !bodyStr.startsWith("http://") && !bodyStr.startsWith("https://")
      ) {
        r2Key = bodyStr;
      }
      if (r2Key) {
        try { await r2Service.deleteObject(r2Key); } catch (e) {}
      }
    }
  }

  // Delete all DirectChat messages + file cleanup
  const findAllDirectUserMessages = await directChatService.findAllDirectUserMessages(userId);
  for (let i = 0; i < findAllDirectUserMessages.length; i++) {
    const removedMessage = await directChatService.removeMessage(findAllDirectUserMessages[i].id);
    if (removedMessage.body) {
      const bodyStr = String(removedMessage.body);
      if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
        const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
        const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
        try { await fs.unlink(imagePath); } catch (e) {}
      }
      const publicBase = r2Service.publicBaseUrl;
      let r2Key = null;
      if (publicBase && bodyStr.startsWith(publicBase)) {
        r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
      } else if (
        !bodyStr.startsWith("files/") && !bodyStr.startsWith("/files/") &&
        !bodyStr.startsWith("http://") && !bodyStr.startsWith("https://")
      ) {
        r2Key = bodyStr;
      }
      if (r2Key) {
        try { await r2Service.deleteObject(r2Key); } catch (e) {}
      }
    }
  }

  // Delete all confessions and their photos
  const userConfessions = await confessionService.findConfessionsByAuthorWithPhotos(userId);
  for (const confession of userConfessions) {
    if (confession.photo) {
      try {
        const confessionImagePath = path.join(__dirname, `../../../uploads${confession.photo}`);
        await fs.unlink(confessionImagePath);
      } catch (e) {}
    }
  }
  await confessionService.deleteConfessionsByAuthor(userId);

  // Delete all call permissions
  await callPermissionService.deleteAllPermissionsForUser(userId);

  // Clean up contacts and blocked lists
  const contactEntries = await contacts.findContactsByOwner(userId);
  for (const entry of contactEntries) {
    await users.removeBlock(entry.user, userId);
  }
  await contacts.deleteAllForUser(userId);
  await users.removeFromAllBlockedMeLists(userId);
  await users.removeFromAllBlockedUsersLists(userId);

  // Delete upload directory
  await fs.rm(
    path.join(__dirname, `../../../uploads/files/${userId}`),
    { recursive: true, force: true }
  );
}

// Create a new User
exports.createUser = async (req, res) => {
  try {
    // const roles = ['USER', 'ADMIN', 'SUPER_ADMIN', 'MODERATOR']
    // console.log(req.body);
    const username = req.body.username;
    const email = req.body.email;
    // users.findUserByEmail(email);
    if (req.body.gender == 0) {
      gender = "Male";
    } else if (req.body.gender == 1) {
      gender = "Female";
    } else if (req.body.gender == 2) {
      gender = "Other";
    } else {
      return res.status(400).send({
        error: "gender must be number between 0 and 2",
      });
    }
    console.log("req.body.birthday: " + req.body.birthday);
    // const birthday = req.body.birthday;
    const birthday = moment(req.body.birthday, "YYYY-MM-DD");
    console.log("birthday: " + birthday.toDate());
    // const date = new Date(birthday);
    const country = req.body.country;
    const status = 1;
    const password = req.body.password;
    const role = "USER";

    let body = {
      username: username,
      email: email,
      gender: gender,
      birthday: birthday,
      status: status,
      password: password,
      role: role,
      country: country,
      fcmToken: req.body.fcmToken || "",
      fcmTokens: req.body.fcmToken ? [req.body.fcmToken] : [],
      ip: req.clientIP || "",
    };
    console.log(body);
    body = await users.beforeCreate(body);
    let data = await users.createUser(body);
    // console.log(data);
    let auth = await users.authorize(data);

    // Fire-and-forget verification email
    emailVerification(email, "verify").catch(console.error);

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
      emailVerified: false,
    });
  } catch (err) {
    return res.status(500).send({
      error: "Some error occurred while creating the users.",
    });
  }
};

// Update a User by the id in the request
exports.update = async (req, res) => {
  let userId = req.user.id;
  const newUserData = req.body;
  let icon;

  console.log("req.file:", req.file);

  // const userInfo = await users.beforeCreate(req.body);
  console.log(req.body);
  let gender;
  if (req.body.gender == 0) {
    gender = "Male";
  } else if (req.body.gender == 1) {
    gender = "Female";
  } else if (req.body.gender == 2) {
    gender = "Other";
  } else {
    return res.status(400).send({
      error: "gender must be number between 0 and 2",
    });
  }

  try {
    // check if file exists
    if (req.file) {
      // new file path
      icon = `/images/${userId}/${req.file.filename}`;
      // make sure the file isn't from assets
      if (!req.user.icon.includes("assets")) {
        // join path for the old file
        const imagePath = path.join(
          __dirname,
          `../../../uploads/${req.user.icon}`
        );
        // join path for new file
        const newImagePath = path.join(__dirname, `../../../uploads/${icon}`);
        // remove the old file
        await fs.unlink(imagePath);
        // rename the new file for the old file name for SEO and compatibility
        await fs.rename(newImagePath, imagePath);
        // set icon to empty string to keep the old path in the database
        // because we set the new file name to the old one no need for change
        icon = "";
      }
    }
    const findUser = await users.findUserByIdWithPassword(userId);

    let newPassword;
    console.log(newUserData.password);
    if (newUserData.password)
      newPassword = await users.beforeCreate(newUserData);

    const date = new Date(newUserData.birthday);
    console.log(newUserData.birthday);
    let body = {
      username: newUserData.username || newUserData.userName || findUser.username,
      // email updates disabled — users keep their original email
      // email: newUserData.email || findUser.email,
      gender: gender || findUser.gender,
      birthday: !isNaN(date.getTime()) ? date : findUser.birthday,
      country: newUserData.country || findUser.country,
      description: newUserData.description || findUser.description,
      password: newPassword ? newPassword.password : findUser.password,
      icon: icon || findUser.icon,
    };
    console.log(body);

    users
      .updateUser(userId, body)
      .then((updatedUser) => {
        if (updatedUser) {
          res.send({
            message: "User was updated successfully.",
          });
        } else {
          res.status(400).send({
            message: `Cannot update User with id=${id}. Maybe User was not found or req.body is empty!`,
          });
        }
      })
      .catch((err) => {
        console.log(err);
        res.status(500).send({
          error: "Error updating User with this id",
        });
      });
  } catch (err) {
    console.log(err);
    res.status(500).send({
      error: "Error updating User with this id",
    });
  }
};

// update user image
exports.updateUserImage = async (req, res) => {
  try {
    const loggedUser = req.user;
    let image = `/assets/img/default.png`;
    if (req.file) {
      image = `/images/${req.user.id}/${req.file.filename}`;
    }
    // console.log(image);
    const updatedUser = await users.updateUserImage(loggedUser._id, image);

    return res.send({
      icon: updatedUser.icon,
    });
  } catch (err) {
    console.log(err);
    res.status(400).send({
      error: "error_in_image",
    });
  }
};

/* Me Route - get the currently logged in user
========================================================= */
exports.me = async (req, res) => {
  try {
    if (req.user) {
      return res.send({
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        icon: req.user.icon,
        country: req.user.country,
        gender: genders.indexOf(req.user.gender),
        birthday: moment(new Date(req.user.birthday)).format("YYYY-MM-DD"),
        role: req.user.role,
        online: req.user.online,
        description: req.user.description,
        emailVerified: req.user.emailVerified || false,
      });
    }
    res.status(404).send({
      errors: [
        {
          error: "not authenticated",
        },
      ],
    });
  } catch (err) {
    console.log(err);
    res.status(500).send({
      error: "bad request",
    });
  }
};

// Find a single User with an id
exports.findOne = async (req, res) => {
  let UserId = req.params.id;
  try {
    const loginUser = await users.findUserById(req.user._id);
    const foundUser = await users.findUserById(UserId);
    if (loginUser.blockedUsers.includes(UserId)) {
      let body = {
        ...foundUser,
        blockedByMe: true,
      };
      console.log(body);
      return res.send({
        ...foundUser._doc,
        id: foundUser._doc._id,
        blockedByMe: true,
      });
    } else if (loginUser.usersBlockedMe.includes(UserId)) {
      return res.send({
        ...foundUser._doc,
        id: foundUser._doc._id,
        blocked: true,
      });
    }
    foundUser.gender = genders.indexOf(foundUser.gender);
    return res.send(foundUser);
  } catch (err) {
    return res.status(404).send({
      error: "user does not exists" + UserId,
    });
  }
};

// get all users
exports.findAllUsers = async (req, res) => {
  const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
    req.query.limit,
    req.query.skip
  );
  const allUsers = await users.findAllUsers(limit, skip);
  return res.send(allUsers);
};

exports.findAllUsersOfARole = async (req, res) => {
  const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
    req.query.limit,
    req.query.skip
  );
  const role = req.query.role.toUpperCase();
  const allUsers = await users.findAllUsersOfARole(role, limit, skip);
  const countAllUsers = await users.countByRole(role);
  return res.send({
    total: countAllUsers,
    users: allUsers,
  });
};

// Delete a User with the specified id in the request
exports.delete = async (req, res) => {
  let userId = req.params.id;
  try {
    await cleanupUserData(userId);
    const deletedUser = await users.deleteUser(userId);
    if (deletedUser) {
      return res.send({
        message: "User was deleted successfully!",
      });
    } else {
      return res.send({
        message: `Cannot delete users with id=${userId}. Maybe users was not found!`,
      });
    }
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Could not delete User with id=" + userId,
    });
  }
};

// Delete own account (self-service)
// Guest → hard delete, Registered User → soft delete
exports.deleteMyAccount = async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;
  try {
    await cleanupUserData(userId);

    if (role === "GUEST") {
      await users.deleteUser(userId);
    } else {
      await users.softDeleteUser(userId);
    }

    return res.send({
      message: "Your account has been deleted successfully.",
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Could not delete your account",
    });
  }
};

// Delete oldest guest users (default 1000, max 100000)
// Query params:
//   - limit: number of guests to process (default 1000, max 100000)
//   - deleteConfessions: if "true", delete users with confessions entirely
//                        if "false" (default), preserve users with confessions but delete their messages
exports.deleteOldestGuests = async (req, res) => {
  try {
    console.log("Deleting oldest guest users...", req.query.limit);
    const MAX_LIMIT = 100000;
    let limit = req.query.limit ? parseInt(req.query.limit) : 1000;
    limit = Math.min(limit, MAX_LIMIT);
    const deleteConfessions = req.query.deleteConfessions === "true";
    const guestUsers = await users.findOldestGuestUsers(limit);

    if (!guestUsers || guestUsers.length === 0) {
      return res.send({
        message: "No guest users found to delete",
        deletedCount: 0,
        preservedWithConfessions: 0,
      });
    }

    let deletedCount = 0;
    let preservedWithConfessions = 0;
    const errors = [];

    for (const guest of guestUsers) {
      try {
        const userId = guest._id;

        // Check if user has confessions
        const userConfessions =
          await confessionService.findConfessionsByAuthorWithPhotos(userId);
        const hasConfessions = userConfessions && userConfessions.length > 0;

        // Delete room messages
        const findMessagesByUserId = await chatRoomService.findMessagesByUserId(
          userId
        );
        for (let i = 0; i < findMessagesByUserId.length; i++) {
          const removedMessage = await chatRoomService.removeMessage(
            findMessagesByUserId[i].id
          );
          if (removedMessage && removedMessage.body) {
            const bodyStr = String(removedMessage.body);
            // Local legacy file cleanup
            if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
              const localPath = bodyStr.startsWith("/")
                ? bodyStr.slice(1)
                : bodyStr;
              const imagePath = path.join(
                __dirname,
                `../../../uploads/${localPath}`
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

        // Delete direct messages
        const findAllDirectUserMessages =
          await directChatService.findAllDirectUserMessages(userId);
        for (let i = 0; i < findAllDirectUserMessages.length; i++) {
          const removedMessage = await directChatService.removeMessage(
            findAllDirectUserMessages[i].id
          );
          if (removedMessage && removedMessage.body) {
            const bodyStr = String(removedMessage.body);
            if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
              const localPath = bodyStr.startsWith("/")
                ? bodyStr.slice(1)
                : bodyStr;
              const imagePath = path.join(
                __dirname,
                `../../../uploads/${localPath}`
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

        // Delete all call permissions for this user
        await callPermissionService.deleteAllPermissionsForUser(userId);

        // If user has confessions and deleteConfessions is false, preserve user and confessions
        if (hasConfessions && !deleteConfessions) {
          // Delete user's files folder (messages files only, not confession photos)
          try {
            await fs.rm(
              path.join(__dirname, `../../../uploads/files/${userId}`),
              { recursive: true, force: true }
            );
          } catch (e) {}
          preservedWithConfessions++;
          continue; // Skip deleting user and confessions
        }

        // Delete all user's confessions and their photos
        for (const confession of userConfessions) {
          if (confession.photo) {
            try {
              const confessionImagePath = path.join(
                __dirname,
                `../../../uploads${confession.photo}`
              );
              await fs.unlink(confessionImagePath);
            } catch (e) {}
          }
        }
        await confessionService.deleteConfessionsByAuthor(userId);

        // Delete the user
        const deletedUser = await users.deleteUser(userId);
        if (deletedUser) {
          // Remove from contact lists
          const contactEntries = await contacts.findContactsByOwner(userId);
          for (const entry of contactEntries) {
            await users.removeBlock(entry.user, deletedUser._id);
          }
          await contacts.deleteAllForUser(userId);
          // Remove from all usersBlockedMe lists
          await users.removeFromAllBlockedMeLists(deletedUser._id);
          // Remove from all blockedUsers lists
          await users.removeFromAllBlockedUsersLists(deletedUser._id);
          // Delete user's files folder
          try {
            await fs.rm(
              path.join(__dirname, `../../../uploads/files/${deletedUser._id}`),
              { recursive: true, force: true }
            );
          } catch (e) {}
          deletedCount++;
        }
      } catch (err) {
        errors.push({ userId: guest._id, error: err.message });
      }
    }

    return res.send({
      message: `Successfully deleted ${deletedCount} guest users, preserved ${preservedWithConfessions} users with confessions`,
      deletedCount,
      preservedWithConfessions,
      totalFound: guestUsers.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Could not delete guest users",
    });
  }
};

// ban user on user ID
exports.banUser = async (req, res) => {
  try {
    const userId = req.body.userId;
    const deletePublicMessages = req.body.deletePublicMessages === true;
    const deletePrivateMessages = req.body.deletePrivateMessages === true;
    const deleteIcon = req.body.deleteIcon === true;

    const updatedUser = await users.banUser(userId);
    if (!updatedUser || updatedUser.status !== 0) {
      return res.status(400).send({ error: "error_in_ban_User" });
    }

    const deleted = {
      publicMessages: false,
      privateMessages: false,
      icon: false,
    };

    // Delete all public (ChatRoom) messages and their file attachments
    if (deletePublicMessages) {
      const roomMessages = await chatRoomService.findMessagesByUserId(userId);
      for (const msg of roomMessages) {
        const removedMessage = await chatRoomService.removeMessage(msg.id);
        if (removedMessage.body) {
          const bodyStr = String(removedMessage.body);
          if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
            const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
            const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
            try { await fs.unlink(imagePath); } catch (e) {}
          }
          const publicBase = r2Service.publicBaseUrl;
          let r2Key = null;
          if (publicBase && bodyStr.startsWith(publicBase)) {
            r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
          } else if (
            !bodyStr.startsWith("files/") && !bodyStr.startsWith("/files/") &&
            !bodyStr.startsWith("http://") && !bodyStr.startsWith("https://")
          ) {
            r2Key = bodyStr;
          }
          if (r2Key) {
            try { await r2Service.deleteObject(r2Key); } catch (e) {}
          }
        }
      }
      deleted.publicMessages = true;
    }

    // Delete all private (DirectChat) messages and their file attachments
    if (deletePrivateMessages) {
      const directMessages = await directChatService.findAllDirectUserMessages(userId);
      for (const msg of directMessages) {
        const removedMessage = await directChatService.removeMessage(msg.id);
        if (removedMessage.body) {
          const bodyStr = String(removedMessage.body);
          if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
            const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
            const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
            try { await fs.unlink(imagePath); } catch (e) {}
          }
          const publicBase = r2Service.publicBaseUrl;
          let r2Key = null;
          if (publicBase && bodyStr.startsWith(publicBase)) {
            r2Key = bodyStr.replace(publicBase, "").replace(/^\//, "");
          } else if (
            !bodyStr.startsWith("files/") && !bodyStr.startsWith("/files/") &&
            !bodyStr.startsWith("http://") && !bodyStr.startsWith("https://")
          ) {
            r2Key = bodyStr;
          }
          if (r2Key) {
            try { await r2Service.deleteObject(r2Key); } catch (e) {}
          }
        }
      }
      deleted.privateMessages = true;
    }

    // Delete profile picture and reset to default
    if (deleteIcon) {
      const userRecord = await users.findUserById(userId);
      if (userRecord && userRecord.icon && !userRecord.icon.includes("assets")) {
        const iconPath = path.join(__dirname, `../../../uploads/${userRecord.icon}`);
        try { await fs.unlink(iconPath); } catch (e) {}
      }
      await users.updateUser(userId, { icon: "/assets/img/default.webp" });
      deleted.icon = true;
    }

    return res.send({ success: "ok", deleted });
  } catch (err) {
    console.error("error_in_ban_User", err);
    res.status(400).send({ error: "error_in_ban_User" });
  }
};

// remove ban on user
exports.removeBanOnUser = async (req, res) => {
  try {
    const userId = req.body.userId;
    const updatedUser = await users.removeBanUser(userId);
    if (updatedUser.status === 1) {
      return res.send({
        success: "ok",
      });
    }
    res.status(400).send({
      error: "error_in_ban_User",
    });
  } catch (err) {
    res.status(400).send({
      error: "error_in_ban_User",
    });
  }
};

// get all banned users
exports.getAllBannedUsers = async (req, res) => {
  const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
    req.query.limit,
    req.query.skip
  );
  try {
    const bannedUsers = await users.findBlockedUsers(limit, skip);
    console.log(bannedUsers);
    return res.send(bannedUsers);
  } catch (err) {
    res.status(400).send({
      error: "error_in_ban_User",
    });
  }
};

// block user
exports.blockUser = async (req, res) => {
  const userInfo = req.user;
  const blockedId = req.body.blockedId;
  try {
    const updatedUser = await users.blockUser(userInfo._id, blockedId);
    return res.send({
      success: "OK",
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "bad request",
    });
  }
};

exports.removeBlockedUser = async (req, res) => {
  const userInfo = req.user;
  const blockedId = req.params.id;
  try {
    // const isFriend = await users.findFriend(blockedId);
    const updatedUser = await users.removeBlockedUserByMe(
      userInfo._id,
      blockedId
    );
    return res.send({
      success: "OK",
    });
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "bad request",
    });
  }
};

exports.contactList = async (req, res) => {
  try {
    const userInfo = req.user;
    let { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );
    const total = await contacts.countContactList(userInfo._id);
    if (!total || skip >= total) {
      return res.send({ total: total || 0, contacts: [] });
    }
    const contactList = await contacts.findContactListSorted(
      userInfo._id, limit, skip
    );
    return res.send({ total, contacts: contactList });
  } catch (err) {
    console.log(err);
    res.send({
      message: "error in getting contact list",
    });
  }
};

exports.contactListForUser = async (req, res) => {
  try {
    const contactList = await contacts.findContactList(req.params.id);
    return res.send(contactList);
  } catch (err) {
    console.log(err);
    res.send({
      message: "error in getting contact list",
    });
  }
};

exports.AddToContactList = async (req, res) => {
  const userInfo = req.user;
  const contactId = req.body.contactId;
  const result = await contacts.addToContactList(userInfo._id, contactId);
  if (result.senderInfo) {
    return res.send({
      success: "user has been added",
    });
  }
  return res.send({
    success: "user already exists in your contact",
  });
};

exports.usersYouBlocked = async (req, res) => {
  const userInfo = req.user;
  try {
    const findAllBlockedUsersByMe = await users.findAllBlockedUsersByMe(
      userInfo._id
    );
    res.send(findAllBlockedUsersByMe.blockedUsers);
  } catch (err) {
    return res.status(400).send({
      error: "bad request",
    });
  }
};

exports.usersBlockedYou = async (req, res) => {
  const userInfo = req.user;
  try {
    const findAllUsersThatBlockedYou = await users.findAllUsersThatBlockedYou(
      userInfo._id
    );
    res.send(findAllUsersThatBlockedYou.usersBlockedMe);
  } catch (err) {
    return res.status(400).send({
      error: "bad request",
    });
  }
};

exports.addOtpInfo = async (req, res) => {
  try {
    const email = req.body.email;
    const password = req.body.password;
    console.log(email, password);
    const isOtpExist = await OTPEmailInfo.findOTPInfo();
    let optResult = null;
    if (isOtpExist.length > 0) {
      optResult = await OTPEmailInfo.updateOTPInfo(isOtpExist[0]._id, {
        email: email,
        password: password,
      });
    } else {
      optResult = await OTPEmailInfo.createOTPInfo({
        email: email,
        password: password,
      });
    }

    res.send(optResult);
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "bad request",
    });
  }
};

exports.findOtpInfo = async (req, res) => {
  try {
    const isOtpExist = await OTPEmailInfo.findOTPInfo();
    res.send(isOtpExist[0]);
  } catch (err) {
    console.log(err);
    return res.status(400).send({
      error: "bad request",
    });
  }
};

// Search users by name (admin and superadmin only)
exports.searchUsers = async (req, res) => {
  try {
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );
    const name = req.query.name;

    if (!name || name.trim() === "") {
      return res.status(400).send({
        error: "name query parameter is required",
      });
    }

    const searchResults = await users.searchUsersByName(name, limit, skip);
    const total = await users.countSearchUsersByName(name);

    return res.send({
      total: total,
      users: searchResults,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error searching users",
    });
  }
};

// Ban an IP address (admin and superadmin only)
exports.banIP = async (req, res) => {
  try {
    const { ip, reason } = req.body;

    if (!ip || ip.trim() === "") {
      return res.status(400).send({
        error: "ip is required",
      });
    }

    // Check if IP is already banned
    const existingBan = await bannedIPService.findBannedIP(ip);
    if (existingBan) {
      return res.status(400).send({
        error: "IP is already banned",
      });
    }

    const bannedIP = await bannedIPService.banIP(ip, reason || "", req.user._id);

    return res.send({
      success: "IP has been banned",
      bannedIP: bannedIP,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error banning IP",
    });
  }
};

// Ban user by their stored IP (admin and superadmin only)
exports.banUserIP = async (req, res) => {
  try {
    const { userId, reason } = req.body;

    if (!userId) {
      return res.status(400).send({
        error: "userId is required",
      });
    }

    // Find the user and get their IP
    const user = await users.findUserById(userId);
    if (!user) {
      return res.status(404).send({
        error: "User not found",
      });
    }

    if (!user.ip || user.ip.trim() === "") {
      return res.status(400).send({
        error: "User does not have an IP address stored",
      });
    }

    // Check if IP is already banned
    const existingBan = await bannedIPService.findBannedIP(user.ip);
    if (existingBan) {
      return res.status(400).send({
        error: "User's IP is already banned",
      });
    }

    const bannedIP = await bannedIPService.banIP(user.ip, reason || "", req.user._id);

    return res.send({
      success: "User's IP has been banned",
      bannedIP: bannedIP,
      username: user.username,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error banning user IP",
    });
  }
};

// Unban an IP address (admin and superadmin only)
exports.unbanIP = async (req, res) => {
  try {
    const { ip } = req.body;

    if (!ip || ip.trim() === "") {
      return res.status(400).send({
        error: "ip is required",
      });
    }

    const unbannedIP = await bannedIPService.unbanIP(ip);

    if (!unbannedIP) {
      return res.status(404).send({
        error: "IP not found in banned list",
      });
    }

    return res.send({
      success: "IP has been unbanned",
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error unbanning IP",
    });
  }
};

// Get all banned IPs (admin and superadmin only)
exports.getBannedIPs = async (req, res) => {
  try {
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    const bannedIPs = await bannedIPService.getAllBannedIPs(limit, skip);
    const total = await bannedIPService.countBannedIPs();

    return res.send({
      total: total,
      bannedIPs: bannedIPs,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error getting banned IPs",
    });
  }
};

// Delete all media messages from rooms and direct chats (superadmin only)
exports.deleteAllMedia = async (req, res) => {
  try {
    console.log("Starting to delete all media messages...");

    let deletedRoomMedia = 0;
    let deletedDirectMedia = 0;
    let deletedLocalFiles = 0;
    let deletedR2Files = 0;
    const errors = [];

    // Helper function to delete media file
    const deleteMediaFile = async (body) => {
      if (!body) return;
      const bodyStr = String(body);

      // Local file deletion
      if (bodyStr.startsWith("files/") || bodyStr.startsWith("/files/")) {
        const localPath = bodyStr.startsWith("/") ? bodyStr.slice(1) : bodyStr;
        const imagePath = path.join(__dirname, `../../../uploads/${localPath}`);
        try {
          await fs.unlink(imagePath);
          deletedLocalFiles++;
        } catch (e) {
          // File might not exist
        }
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
        // Might be just an R2 key
        r2Key = bodyStr;
      }
      if (r2Key) {
        try {
          await r2Service.deleteObject(r2Key);
          deletedR2Files++;
        } catch (e) {
          // Ignore R2 errors
        }
      }
    };

    // Delete room media messages
    const roomMediaMessages = await chatRoomService.findAllMediaMessages();
    console.log(`Found ${roomMediaMessages.length} room media messages`);

    for (const message of roomMediaMessages) {
      try {
        await deleteMediaFile(message.body);
        await chatRoomService.deleteMessageById(message._id);
        deletedRoomMedia++;
      } catch (err) {
        errors.push({ type: "room", id: message._id, error: err.message });
      }
    }

    // Delete direct chat media messages
    const directMediaMessages = await directChatService.findAllMediaMessages();
    console.log(`Found ${directMediaMessages.length} direct media messages`);

    for (const message of directMediaMessages) {
      try {
        await deleteMediaFile(message.body);
        await directChatService.deleteMessageById(message._id);
        deletedDirectMedia++;
      } catch (err) {
        errors.push({ type: "direct", id: message._id, error: err.message });
      }
    }

    console.log("Finished deleting all media messages");

    return res.send({
      success: "All media messages deleted",
      deletedRoomMedia,
      deletedDirectMedia,
      deletedLocalFiles,
      deletedR2Files,
      totalDeleted: deletedRoomMedia + deletedDirectMedia,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error deleting media messages",
    });
  }
};

// Get all IP logs (admin and superadmin only)
exports.getIPLogs = async (req, res) => {
  try {
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    const logs = await userIPLogService.findAllLogs(limit, skip);
    const total = await userIPLogService.countAllLogs();

    return res.send({
      total,
      logs,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error getting IP logs",
    });
  }
};

// Get IP logs by user ID (admin and superadmin only)
exports.getIPLogsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    const logs = await userIPLogService.findLogsByUserId(userId, limit, skip);
    const total = await userIPLogService.countLogsByUserId(userId);
    const uniqueIPs = await userIPLogService.getUniqueIPsForUser(userId);

    return res.send({
      total,
      uniqueIPs,
      logs,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error getting IP logs for user",
    });
  }
};

// Get IP logs by IP address (admin and superadmin only)
exports.getIPLogsByIP = async (req, res) => {
  try {
    const { ip } = req.params;
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    const logs = await userIPLogService.findLogsByIP(ip, limit, skip);
    const total = await userIPLogService.countLogsByIP(ip);

    return res.send({
      total,
      logs,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error getting IP logs for IP address",
    });
  }
};

// Delete old IP logs (superadmin only)
exports.deleteOldIPLogs = async (req, res) => {
  try {
    const days = req.query.days ? parseInt(req.query.days) : 30;

    const result = await userIPLogService.deleteLogsOlderThan(days);

    return res.send({
      success: `Deleted logs older than ${days} days`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error deleting old IP logs",
    });
  }
};

// Setup encryption keys for current user (generate if not exists)
exports.setupEncryption = async (req, res) => {
  try {
    const userId = req.user._id;
    const result = await encryptionService.setupUserEncryption(userId);

    return res.send({
      publicKey: result.publicKey,
      privateKey: result.privateKey,
      created: !result.alreadyExists,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error setting up encryption",
    });
  }
};

// Get current user's encryption keys
exports.getEncryptionKeys = async (req, res) => {
  try {
    const userId = req.user.id;
    const keys = await encryptionService.getUserKeys(userId);

    if (!keys) {
      return res.status(404).send({
        error: "Encryption keys not found. Call setup first.",
      });
    }

    return res.send({
      publicKey: keys.publicKey,
      privateKey: keys.privateKey,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error getting encryption keys",
    });
  }
};

// Get another user's public key
exports.getUserPublicKey = async (req, res) => {
  try {
    const userId = req.params.userId;
    const publicKey = await encryptionService.getUserPublicKey(userId);

    if (!publicKey) {
      return res.status(404).send({
        error: "User has no encryption keys",
      });
    }

    return res.send({
      publicKey: publicKey,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      error: "Error getting user public key",
    });
  }
};
