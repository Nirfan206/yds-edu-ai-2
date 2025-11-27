const User = require("../models/User.model");
const bcrypt = require("bcryptjs");
const logger = require('./logger'); // Import the logger

async function createDefaultAdmin() {
  try {
    // -------------------------------------------
    // Default Admin credentials from .env
    // -------------------------------------------
    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL || "admin@yds.com";
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123";

    // -------------------------------------------
    // Check if admin exists
    // -------------------------------------------
    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      logger.info("✔ Default Admin already exists");
      return;
    }

    // -------------------------------------------
    // Hash password
    // -------------------------------------------
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // -------------------------------------------
    // Create admin
    // -------------------------------------------
    await User.create({
      name: "Super Admin",
      email: adminEmail,
      password: hashedPassword,
      roles: ["SUPER_ADMIN"],
      activeRole: "SUPER_ADMIN",
    });

    logger.info("🔥 Default Admin Created Successfully!");

    // Do NOT print password in production
    if (process.env.NODE_ENV !== "production") {
      logger.info(`Login Email: ${adminEmail}`);
      logger.info(`Password: ${adminPassword}`);
    } else {
      logger.info("Admin credentials stored safely. (Not displayed in production)");
    }

  } catch (error) {
    logger.error(`❌ Error creating default admin: ${error.message}`);
  }
}

module.exports = createDefaultAdmin;
