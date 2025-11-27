/**
 * Test MongoDB Connection + Model Loading
 */

require("dotenv").config();
const mongoose = require("mongoose");

const testConnection = async () => {
  try {
    console.log("🔄 Testing MongoDB connection...");

    const MONGO_URI =
      process.env.MONGODB_URI || "mongodb://localhost:27017/yds-eduai";

    console.log("📍 URI:", MONGO_URI);

    // Connect
    const conn = await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB Connected Successfully!");
    console.log(`   Host: ${conn.connection.host}`);
    console.log(`   Database: ${conn.connection.name}`);
    console.log(`   Ready State: ${conn.connection.readyState}`);

    // List collections
    const collections = await conn.connection.db
      .listCollections()
      .toArray();

    console.log(`\n📊 Collections (${collections.length}):`);
    collections.forEach((col) => console.log(`   - ${col.name}`));

    console.log("\n🧪 Testing Models...");

    // Load Models Safely
    let User, College, Subject, Content, Quiz;

    try {
      User = require("./src/models/User.model");
      College = require("./src/models/College.model");
      Subject = require("./src/models/Subject.model");
      Content = require("./src/models/Content.model");
      Quiz = require("./src/models/Quiz.model");
      console.log("✅ All models loaded successfully!");
    } catch (modelErr) {
      console.error("❌ Error loading models:", modelErr.message);
    }

    // Count documents (skip if models failed)
    if (User && College && Subject) {
      const userCount = await User.countDocuments();
      const collegeCount = await College.countDocuments();
      const subjectCount = await Subject.countDocuments();

      console.log("\n📈 Document Counts:");
      console.log(`   Users: ${userCount}`);
      console.log(`   Colleges: ${collegeCount}`);
      console.log(`   Subjects: ${subjectCount}`);
    }

    // Close DB
    await mongoose.connection.close();
    console.log("\n✅ Connection test completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Connection test failed:", error.message);
    process.exit(1);
  }
};

testConnection();
