const crypto = require("crypto");
const bcrypt = require("bcryptjs");

// ------------------------------------------------------------
// 1️⃣ AES-256-GCM Encryption Setup
// ------------------------------------------------------------

const algorithm = "aes-256-gcm";

// Key must be exactly 32 bytes
if (!process.env.ENCRYPTION_KEY) {
  throw new Error("ENCRYPTION_KEY missing in .env (Must be 32 characters)");
}

const key = Buffer.from(process.env.ENCRYPTION_KEY, "utf8");
if (key.length !== 32) {
  throw new Error("ENCRYPTION_KEY must be exactly 32 bytes long");
}

// ------------------------------------------------------------
// 2️⃣ Encrypt Text or JSON
// ------------------------------------------------------------
const encrypt = (data) => {
  try {
    const text = typeof data === "string" ? data : JSON.stringify(data);

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(algorithm, key, iv);

    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");

    const authTag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString("hex"),
      authTag: authTag.toString("hex"),
    };
  } catch (error) {
    console.error("Encryption Error:", error.message);
    throw new Error("Encryption failed");
  }
};

// ------------------------------------------------------------
// 3️⃣ Decrypt Text or JSON
// ------------------------------------------------------------
const decrypt = (payload) => {
  try {
    const { encrypted, iv, authTag } = payload;

    const decipher = crypto.createDecipheriv(
      algorithm,
      key,
      Buffer.from(iv, "hex")
    );

    decipher.setAuthTag(Buffer.from(authTag, "hex"));

    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");

    // Try converting back to JSON if possible
    try {
      return JSON.parse(decrypted);
    } catch {
      return decrypted;
    }
  } catch (error) {
    console.error("Decryption Error:", error.message);
    throw new Error("Decryption failed");
  }
};

// ------------------------------------------------------------
// 4️⃣ Hash Password
// ------------------------------------------------------------
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(12); // stronger salt
  return await bcrypt.hash(password, salt);
};

// ------------------------------------------------------------
// 5️⃣ Compare Password
// ------------------------------------------------------------
const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

module.exports = {
  encrypt,
  decrypt,
  hashPassword,
  comparePassword,
};
