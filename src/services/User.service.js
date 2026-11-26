const UserModel = require("../models/User.model");
const bcrypt = require("bcrypt");
const AuthToken = require("../services/Token.service");
const mongoose = require("mongoose");
const authTokenObj = new AuthToken();
module.exports = class User {
  constructor() {}

  // create user
  createUser(userInfo) {
    const result = UserModel.create(userInfo);
    if (result) {
      return result;
    } else {
      return {
        error: "Error with the creation User",
      };
    }
  }

  // reset user password
  resetUserPassword(userId, newPassword) {
    const result = UserModel.findByIdAndUpdate(
      {
        _id: userId,
      },
      {
        $set: {
          password: newPassword,
        },
      }
    );

    if (result) {
      return result;
    } else {
      return {
        error: "Error with the update User",
      };
    }
  }

  // delete user
  deleteUser(userId) {
    const result = UserModel.findOneAndDelete({
      _id: userId,
    });

    if (result) {
      return result;
    } else {
      return {
        error: "Error with the delete User",
      };
    }
  }

  // soft delete user (mark as deleted, reset icon)
  softDeleteUser(userId) {
    return UserModel.findByIdAndUpdate(userId, {
      deleted: true,
      icon: "/assets/img/default.webp",
    }, { new: true });
  }

  // find user by id
  findUserById(userId) {
    const result = UserModel.findById(
      {
        _id: userId,
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
        email: 1,
        emailVerified: 1,
        blockedUsers: 1,
        usersBlockedMe: 1,
        status: 1,
        ip: 1,
        fcmToken: 1,
        fcmTokens: 1,
      }
    );
    if (result) return result;
    else
      return {
        error: "Error with the getting User",
      };
  }

  // find user by id
  findUserByIdWithPassword(userId) {
    const result = UserModel.findById(
      {
        _id: userId,
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
        email: 1,
        password: 1,
        status: 1,
      }
    );
    if (result) return result;
    else
      return {
        error: "Error with the getting User",
      };
  }

  // find user by email
  findUserByEmail(email) {
    const result = UserModel.findOne(
      {
        email: email,
      },
      {
        password: 0,
      }
    );
    if (result) return result;
    else
      return {
        error: "Error with the getting User",
      };
  }

  // find all users
  findAllUsers() {
    const result = UserModel.find(
      {
        status: 1,
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
        status: 1,
      }
    );
    if (result) return result;
    else
      return {
        error: "Error with the getting All Users",
      };
  }

  // find all users
  findAllUsers(limit, offset) {
    const result = UserModel.find(
      {
        status: 1,
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
        status: 1,
      }
    )
      .limit(limit)
      .skip(offset);
    if (result) return result;
    else
      return {
        error: "Error with the getting All Users",
      };
  }

  // find all users Ids of a role
  findAllUsersOfARole(role, limit, offset) {
    // console.log(role)
    const result = UserModel.find(
      {
        role: role,
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
        status: 1,
        createdAt: 1,
      }
    )
      .limit(limit)
      .skip(offset);
    if (result) return result;
    else
      return {
        error: "Error with finding the ids of all users in that role.",
      };
  }

  // update user
  updateUser(userId, userInfo) {
    const result = UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      userInfo,
      {
        new: true,
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
        email: 1,
        blockedUsers: 1,
        usersBlockedMe: 1,
        status: 1,
      }
    );
    if (result) return result;
    else
      return {
        error: "Error with update user.",
      };
  }

  // count by role
  countByRole(role) {
    const count = UserModel.countDocuments({
      role: role,
    });
    return count;
  }

  // set up the hook so for encrypting user password
  beforeCreate(user, options = {}) {
    return this.cryptPassword(user.password)
      .then((success) => {
        user.password = success;
        return user;
      })
      .catch((err) => {
        if (err) console.log(err);
      });
  }

  // crypt password using bcrypt
  cryptPassword(password) {
    return new Promise(function (resolve, reject) {
      bcrypt.genSalt(10, function (err, salt) {
        if (err) return reject(err);
        bcrypt.hash(password, salt, function (err, hash) {
          if (err) return reject(err);
          return resolve(hash);
        });
      });
    });
  }

  // generate reset token for forgot password
  async generateResetToken() {
    const user = this;

    const resetToken = await authTokenObj.generateResetToken(this.id);

    // await user.addAuthToken(resetToken);
    // await addAuthToken.addAuthToken(resetToken);
    return {
      user,
      resetToken,
    };
  }

  // compare password
  async comparePassword(oldPassword, userPassword) {
    return bcrypt.compareSync(oldPassword, userPassword);
  }

  // reset password
  async resetPassword(userId, newPassword) {
    bcrypt.genSalt(10, (err, salt) => {
      if (err) {
        throw new Error();
      }
      bcrypt.hash(newPassword, salt, async (err, hash) => {
        if (err) {
          throw new Error();
        }
        const password = hash;
        console.log(hash);
        await UserModel.findOneAndUpdate(
          {
            _id: userId,
          },
          {
            password: password,
          }
        );
      });
    });
  }

  // This is a class method, it is not called on an individual
  // user object, but rather the class as a whole.
  // e.g. User.authenticate('user1', 'password1234')
  async authenticate(email, password) {
    const user = await UserModel.findOne({
      email: email,
    });

    if (user) {
      if (user.status === 0) {
        return null;
      }
    }

    // console.log(user);
    // bcrypt is a one-way hashing algorithm that allows us to
    // store strings on the database rather than the raw
    // passwords. Check out the docs for more detail

    if (password) {
      if (bcrypt.compareSync(password, user.password)) {
        return this.authorize(user);
      }
    }

    throw new Error("invalid password");
  }

  async googleAuthenticate(google, email) {
    const user = await UserModel.findOne({
      google: google,
    });

    if (user) {
      if (user.status === 0) {
        return null;
      }
    }

    return this.authorize(user);
  }

  async authorize(user) {
    // console.log(user);
    // create a new auth token associated to 'this' user
    // by calling the AuthToken class method we created earlier
    // and passing it the user id
    const authToken = await authTokenObj.generate(user._id);
    return {
      user,
      authToken,
    };
  }

  // logout will delete token from database delete token just set the token status to 0
  async logout(authToken) {
    await authTokenObj.deleteToken(authToken);
    return;
  }

  // update user image
  updateUserImage(userId, icon) {
    console.log(userId);
    const result = UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        icon: icon,
      }
    );
    return result;
  }

  // ban user
  banUser(userId) {
    const result = UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $set: {
          status: 0,
        },
      },
      {
        new: true,
      }
    );
    console.log("banUser");
    return result;
  }

  // remove user banned
  removeBanUser(userId) {
    const result = UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $set: {
          status: 1,
        },
      },
      {
        new: true,
      }
    );
    return result;
  }

  // find blocked user
  findBlockedUser(userId) {
    const result = UserModel.exists({
      _id: userId,
      status: 0,
    });
    return result;
  }

  // find blocked users
  findBlockedUsers(limit, skip) {
    const result = UserModel.find(
      {
        status: 0,
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
      }
    )
      .limit(limit)
      .skip(skip);
    return result;
  }

  // get streamers
  getStreamersNow() {
    const result = UserModel.find(
      {
        streaming: true,
      },
      {
        _id: 1,
        username: 1,
      }
    );
    return result;
  }

  // count all users
  countAllUsers() {
    const count = UserModel.countDocuments({
      role: "USER",
      status: 1,
    });
    return count;
  }

  // count all guests
  countAllGuests() {
    const count = UserModel.countDocuments({
      role: "GUEST",
      status: 1,
    });
    return count;
  }

  // count all users
  countAllOnlineUsers() {
    const count = UserModel.countDocuments({
      online: true,
      status: 1,
    });
    return count;
  }

  // set all users offline
  setAllUsersOffline() {
    return UserModel.updateMany(
      { online: true },
      { $set: { online: false } }
    );
  }

  // update lastSeen timestamp for a user
  updateLastSeen(userId) {
    return UserModel.findByIdAndUpdate(
      userId,
      { $set: { lastSeen: new Date() } }
    );
  }

  // mark users as offline if they haven't been seen in X minutes
  // returns the user IDs that were marked offline
  async markInactiveUsersOffline(minutes) {
    const cutoffTime = new Date(Date.now() - minutes * 60 * 1000);

    // First, find the users that will be marked offline
    // Include users without lastSeen field (old users) or lastSeen older than cutoff
    const inactiveUsers = await UserModel.find(
      {
        online: true,
        $or: [
          { lastSeen: { $lt: cutoffTime } },
          { lastSeen: { $exists: false } }
        ]
      },
      { _id: 1 }
    );

    const userIds = inactiveUsers.map(u => u._id.toString());

    // Then update them
    if (userIds.length > 0) {
      await UserModel.updateMany(
        { _id: { $in: userIds } },
        { $set: { online: false } }
      );
    }

    return userIds;
  }

  // is email exists
  isEmailExists(email) {
    const result = UserModel.exists({
      email: email,
    });
    return result;
  }








  async blockUser(myId, userId) {
    let blockerUser, blockedUser;
    blockerUser = await UserModel.findOneAndUpdate(
      {
        _id: myId,
        blockedUsers: {
          $ne: userId,
        },
      },
      {
        $push: {
          blockedUsers: userId,
        },
      }
    );

    blockedUser = await UserModel.findOneAndUpdate(
      {
        _id: userId,
        usersBlockedMe: {
          $ne: myId,
        },
      },
      {
        $push: {
          usersBlockedMe: myId,
        },
      }
    );
    return {
      blockerUser,
      blockedUser,
    };
  }

  findBlockedUserByMe(myId, blockedId) {
    const result = UserModel.findOne({
      _id: myId,
      blockedUsers: blockedId,
    });
    return result;
  }

  async removeBlockedUserByMe(myId, blockedId) {
    console.log(myId, blockedId);
    const blockerUser = await UserModel.findOneAndUpdate(
      {
        _id: myId,
      },
      {
        $pull: {
          blockedUsers: blockedId,
        },
      }
    );

    const blockedUser = await UserModel.findOneAndUpdate(
      {
        _id: blockedId,
      },
      {
        $pull: {
          usersBlockedMe: myId,
        },
      }
    );

    return {
      blockerUser,
      blockedUser,
    };
  }

  async removeBlock(userId, blockedId) {
    const blockerUser = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $pull: {
          blockedUsers: blockedId,
        },
      }
    );

    const blockedUser = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $pull: {
          usersBlockedMe: blockedId,
        },
      }
    );

    return {
      blockerUser,
      blockedUser,
    };
  }




  findContact(myId, contactId) {
    const result = UserModel.findOne({
      _id: myId,
      friendsList: contactId,
    });
    return result;
  }

  findAllBlockedUsersByMe(userId) {
    const result = UserModel.findById({
      _id: userId,
    }).populate("blockedUsers", {
      _id: 1,
      username: 1,
      birthday: 1,
      role: 1,
      gender: 1,
      icon: 1,
      country: 1,
    });
    return result;
  }

  findAllUsersThatBlockedYou(userId) {
    const result = UserModel.findById({
      _id: userId,
    }).populate("usersBlockedMe", {
      _id: 1,
      username: 1,
      birthday: 1,
      role: 1,
      gender: 1,
      icon: 1,
      country: 1,
    });
    return result;
  }

  // Find users by multiple IDs
  findUsersByIds(userIds) {
    const result = UserModel.find({
      _id: { $in: userIds }
    }).select('_id username fcmToken fcmTokens');
    return result;
  }

  // Get all users with FCM tokens for broadcasting
  getAllUsersWithFCMTokens() {
    const result = UserModel.find({
      fcmToken: { $exists: true, $ne: "" }
    }).select('_id username fcmToken fcmTokens');
    return result;
  }

  // Find oldest guest users (sorted by createdAt ascending)
  findOldestGuestUsers(limit = 1000) {
    const result = UserModel.find({
      role: "GUEST"
    })
      .sort({ createdAt: 1 })
      .limit(limit);
    return result;
  }

  // Remove a user from all usersBlockedMe lists (when user is deleted)
  removeFromAllBlockedMeLists(userId) {
    const result = UserModel.updateMany(
      {
        usersBlockedMe: userId,
      },
      {
        $pull: {
          usersBlockedMe: userId,
        },
      }
    );
    return result;
  }

  // Remove a user from all blockedUsers lists (when user is deleted)
  removeFromAllBlockedUsersLists(userId) {
    const result = UserModel.updateMany(
      {
        blockedUsers: userId,
      },
      {
        $pull: {
          blockedUsers: userId,
        },
      }
    );
    return result;
  }

  // Search users by name (case-insensitive)
  searchUsersByName(name, limit, offset) {
    const result = UserModel.find(
      {
        username: { $regex: name, $options: "i" },
      },
      {
        _id: 1,
        username: 1,
        birthday: 1,
        role: 1,
        gender: 1,
        icon: 1,
        country: 1,
        online: 1,
        seen: 1,
        description: 1,
        streaming: 1,
        status: 1,
        email: 1,
        createdAt: 1,
        ip: 1,
      }
    )
      .limit(limit)
      .skip(offset);
    return result;
  }

  // Count users matching search
  countSearchUsersByName(name) {
    const count = UserModel.countDocuments({
      username: { $regex: name, $options: "i" },
    });
    return count;
  }
};
