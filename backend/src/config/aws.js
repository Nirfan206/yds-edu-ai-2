const AWS = require("aws-sdk");

// ------------------------------------------------------------
// 1️⃣ AWS Configuration
// ------------------------------------------------------------
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || "us-east-1",
});

const s3 = new AWS.S3();

// ------------------------------------------------------------
// 2️⃣ Upload File to S3
// ------------------------------------------------------------
const uploadToS3 = async (file, folder = "uploads") => {
  if (!file || !file.buffer) {
    throw new Error("Invalid file input");
  }
  if (!process.env.AWS_S3_BUCKET) {
    throw new Error("AWS_S3_BUCKET missing in .env");
  }

  const key = `${folder}/${Date.now()}-${file.originalname}`;

  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
    ACL: "private", // secure
  };

  try {
    const result = await s3.upload(params).promise();
    return {
      url: result.Location,
      key: key, // important for later delete / signed URL
    };
  } catch (error) {
    console.error("S3 Upload Error:", error);
    throw new Error("File upload failed");
  }
};

// ------------------------------------------------------------
// 3️⃣ Generate Signed URL (for private files)
// ------------------------------------------------------------
const getSignedUrl = async (key, expiresIn = 3600) => {
  if (!key) throw new Error("S3 key is required");
  if (!process.env.AWS_S3_BUCKET) {
    throw new Error("AWS_S3_BUCKET missing in .env");
  }

  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    Expires: expiresIn,
  };

  try {
    return await s3.getSignedUrlPromise("getObject", params);
  } catch (error) {
    console.error("S3 Signed URL Error:", error);
    throw new Error("Failed to generate signed URL");
  }
};

// ------------------------------------------------------------
// 4️⃣ Delete File from S3
// ------------------------------------------------------------
const deleteFromS3 = async (key) => {
  if (!key) throw new Error("S3 key is required");

  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
  };

  try {
    await s3.deleteObject(params).promise();
    return true;
  } catch (error) {
    console.error("S3 Delete Error:", error);
    throw new Error("File deletion failed");
  }
};

module.exports = {
  s3,
  uploadToS3,
  getSignedUrl,
  deleteFromS3,
};
