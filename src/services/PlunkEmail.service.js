const axios = require("axios");
const crypto = require("crypto");

module.exports = class PlunkEmail {
  constructor() {
    this.apiKey = process.env.PLUNK_API_KEY;
    this.apiUrl = "https://next-api.useplunk.com/v1/send";
    this.from = process.env.PLUNK_FROM_EMAIL; // must be on a verified Plunk domain
    this.fromName = process.env.PLUNK_FROM_NAME || "Chatting";
  }

  async sendEmail({ to, subject, body }) {
    if (!this.apiKey) throw new Error("PLUNK_API_KEY is not set");
    if (!this.from) throw new Error("PLUNK_FROM_EMAIL is not set");

    try {
      const response = await axios.post(
        this.apiUrl,
        {
          to,
          subject,
          body,
          from: { name: this.fromName, email: this.from },
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
            "Idempotency-Key": crypto.randomUUID(),
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error(
        "Plunk send failed:",
        error.response?.status,
        error.response?.data || error.message
      );
      throw error;
    }
  }

  async sendVerificationEmail(email, code) {
    const subject = "Verify your email";
    const body = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #333;">Email Verification</h2>
        <p style="color: #555; font-size: 16px;">
          Please enter the verification code below to verify your email address:
        </p>
        <div style="background: #f4f4f4; border-radius: 8px; padding: 20px; text-align: center; margin: 24px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #222;">${code}</span>
        </div>
        <p style="color: #888; font-size: 14px;">This code expires in 10 minutes.</p>
      </div>
    `;
    return this.sendEmail({ to: email, subject, body });
  }

  async sendPasswordResetEmail(email, code) {
    const subject = "Reset your password";
    const body = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #333;">Password Reset</h2>
        <p style="color: #555; font-size: 16px;">
          Please enter the code below to reset your password:
        </p>
        <div style="background: #f4f4f4; border-radius: 8px; padding: 20px; text-align: center; margin: 24px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #222;">${code}</span>
        </div>
        <p style="color: #888; font-size: 14px;">This code expires in 10 minutes.</p>
      </div>
    `;
    return this.sendEmail({ to: email, subject, body });
  }
};
