const AWS = require('aws-sdk');

class R2Service {
  constructor() {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const endpoint = process.env.R2_ENDPOINT || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : undefined);

    if (!endpoint || !accessKeyId || !secretAccessKey) {
      // Defer throwing to method calls to allow app to start without envs in non-R2 flows
    }

    this.bucket = process.env.R2_BUCKET_NAME;
    this.publicBaseUrl = process.env.R2_PUBLIC_BASE_URL; // e.g., https://cdn.example.com or https://<bucket>.<account>.r2.cloudflarestorage.com

    this.s3 = new AWS.S3({
      endpoint,
      accessKeyId,
      secretAccessKey,
      signatureVersion: 'v4',
      s3ForcePathStyle: true,
      forcePathStyle: true,
      region: 'auto',
    });
  }

  ensureConfigured() {
    if (!this.bucket) throw new Error('R2_BUCKET_NAME is not configured');
    if (!this.s3) throw new Error('R2 S3 client is not configured');
  }

  buildPublicUrl(key) {
    if (!this.publicBaseUrl) return null;
    const base = this.publicBaseUrl.endsWith('/') ? this.publicBaseUrl.slice(0, -1) : this.publicBaseUrl;
    return `${base}/${key}`;
  }

  async getPresignedPutUrl(key, contentType, expiresSeconds = 300) {
    this.ensureConfigured();
    const params = {
      Bucket: this.bucket,
      Key: key,
      Expires: expiresSeconds,
      ContentType: contentType,
    };
    return this.s3.getSignedUrl('putObject', params);
  }

  async getPresignedGetUrl(key, expiresSeconds = 300) {
    this.ensureConfigured();
    const params = {
      Bucket: this.bucket,
      Key: key,
      Expires: expiresSeconds,
    };
    return this.s3.getSignedUrl('getObject', params);
  }

  async deleteObject(key) {
    this.ensureConfigured();
    if (!key) return;
    const params = { Bucket: this.bucket, Key: key };
    try {
      await this.s3.deleteObject(params).promise();
    } catch (err) {
      // Ignore delete errors to avoid breaking flow when object doesn't exist
    }
  }
}

module.exports = R2Service;


