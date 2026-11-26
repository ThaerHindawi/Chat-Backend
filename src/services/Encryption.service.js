const nacl = require("tweetnacl");
const { encodeBase64, decodeBase64 } = require("tweetnacl-util");
const UserModel = require("../models/User.model");

module.exports = class EncryptionService {
  constructor() {}

  generateKeyPair() {
    const keyPair = nacl.box.keyPair();
    return {
      publicKey: encodeBase64(keyPair.publicKey),
      privateKey: encodeBase64(keyPair.secretKey),
    };
  }

  async setupUserEncryption(userId) {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    if (user.encryption && user.encryption.publicKey) {
      return {
        publicKey: user.encryption.publicKey,
        privateKey: user.encryption.privateKey,
        alreadyExists: true,
      };
    }

    const keyPair = this.generateKeyPair();

    await UserModel.findByIdAndUpdate(userId, {
      $set: {
        encryption: {
          publicKey: keyPair.publicKey,
          privateKey: keyPair.privateKey,
          createdAt: new Date(),
        },
      },
    });

    return {
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
      alreadyExists: false,
    };
  }

  async getUserKeys(userId) {
    const user = await UserModel.findById(userId).select("encryption");
    if (!user) {
      throw new Error("User not found");
    }

    if (!user.encryption || !user.encryption.publicKey) {
      return null;
    }

    return {
      publicKey: user.encryption.publicKey,
      privateKey: user.encryption.privateKey,
    };
  }

  async getUserPublicKey(userId) {
    const user = await UserModel.findById(userId).select("encryption.publicKey");
    if (!user) {
      throw new Error("User not found");
    }

    if (!user.encryption || !user.encryption.publicKey) {
      return null;
    }

    return user.encryption.publicKey;
  }
};
