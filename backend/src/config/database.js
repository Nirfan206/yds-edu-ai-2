const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error("MONGODB_URI is missing in .env");
    }

    // New Mongoose connection (no deprecated options needed)
    const conn = await mongoose.connect(mongoURI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // ---------------------------------------
    // Mongoose Connection Event Logs
    // ---------------------------------------
    mongoose.connection.on("disconnected", () => {
      console.log("⚠️ MongoDB Disconnected");
    });

    mongoose.connection.on("reconnected", () => {
      console.log("🔄 MongoDB Reconnected");
    });

    mongoose.connection.on("error", (err) => {
      console.error("❌ MongoDB Error:", err.message);
    });

  } catch (error) {
    console.error("❌ MongoDB Connection Failed:", error.message);

    // Retry after 5 seconds to handle temporary failures
    setTimeout(connectDB, 5000);
  }
};

module.exports = connectDB;
