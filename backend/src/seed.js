const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User.model');
const College = require('./models/College.model');
const Subject = require('./models/Subject.model');

const seedDatabase = async () => {
  try {
    console.log("🔗 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/yds-eduai");
    console.log("✅ MongoDB Connected\n");

    /* ============================================================
       🚮 CLEAN OLD TEST USERS
    ============================================================ */
    await User.deleteMany({
      email: {
        $in: [
          "admin@yds.com",
          "manager@yds.com",
          "teacher@yds.com",
          "student@yds.com",
        ],
      },
    });
    console.log("🧹 Old test users cleared\n");

    /* ============================================================
       🔐 COMMON HASHED PASSWORD
    ============================================================ */
    const defaultPassword = await bcrypt.hash("Admin@123", 10);

    /* ============================================================
       1️⃣ CREATE SUPER ADMIN
    ============================================================ */
    const superAdmin = await User.create({
      name: "Super Admin",
      email: "admin@yds.com",
      password: defaultPassword,
      roles: ["SUPER_ADMIN"],
      activeRole: "SUPER_ADMIN",
      isActive: true,
    });
    console.log("👑 SUPER ADMIN:", superAdmin.email);

    /* ============================================================
       2️⃣ CREATE MANAGER
    ============================================================ */
    const manager = await User.create({
      name: "Test Manager",
      email: "manager@yds.com",
      password: defaultPassword,
      roles: ["COLLEGE_MANAGER"],
      activeRole: "COLLEGE_MANAGER",
      isActive: true,
    });
    console.log("🧑‍💼 MANAGER:", manager.email);

    /* ============================================================
       3️⃣ CREATE COLLEGE (Manager Required)
    ============================================================ */
    let college = await College.findOne({ code: "YDS001" });

    if (!college) {
      college = await College.create({
        name: "YDS Test College",
        code: "YDS001",
        managerId: manager._id,
        address: {
          street: "Test Road",
          city: "Hyderabad",
          state: "Telangana",
          pincode: "500001",
        },
        contact: { email: "info@yds.edu", phone: "1234567890" },
        settings: {
          academicYear: "2024-25",
          semesters: [1, 2, 3, 4, 5, 6, 7, 8],
          branches: ["CSE", "ECE", "ME", "CE"],
          years: [1, 2, 3, 4],
        },
      });

      manager.collegeId = college._id;
      await manager.save();
    }

    console.log("🏫 COLLEGE:", college.name);

    /* ============================================================
       4️⃣ CREATE TEACHER
    ============================================================ */
    const teacher = await User.create({
      name: "Teacher One",
      email: "teacher@yds.com",
      password: defaultPassword,
      roles: ["TEACHER"],
      activeRole: "TEACHER",
      collegeId: college._id,
      teacherData: {
        employeeId: "T001",
        department: "CSE",
        subjects: [],
      },
      isActive: true,
    });
    console.log("👨‍🏫 TEACHER:", teacher.email);

    /* ============================================================
       5️⃣ CREATE STUDENT
    ============================================================ */
    const student = await User.create({
      name: "Student One",
      email: "student@yds.com",
      password: defaultPassword,
      roles: ["STUDENT"],
      activeRole: "STUDENT",
      collegeId: college._id,
      studentData: {
        rollNumber: "S001",
        year: 2,
        branch: "CSE",
        semester: 3,
        subjects: [],
      },
      isActive: true,
    });
    console.log("🎓 STUDENT:", student.email);

    /* ============================================================
       6️⃣ CREATE SUBJECT
    ============================================================ */
    const subject = await Subject.create({
      name: "Data Structures",
      code: "CS301",
      collegeId: college._id,
      year: 2,
      branch: "CSE",
      semester: 3,
      teacherId: teacher._id,
      units: [
        { number: 1, name: "Intro", description: "Basics" },
        { number: 2, name: "Arrays", description: "Array operations" },
        { number: 3, name: "Linked Lists", description: "LL implementation" },
      ],
      credits: 4,
    });

    console.log("📘 SUBJECT:", subject.name);

    /* ============================================================
       7️⃣ UPDATE TEACHER & STUDENT WITH SUBJECT
    ============================================================ */
    teacher.teacherData.subjects.push(subject._id);
    await teacher.save();

    student.studentData.subjects.push(subject._id);
    await student.save();

    /* ============================================================
       🎉 DONE
    ============================================================ */
    console.log("\n🎉 Seed Data Created Successfully!");
    console.log("\n📢 Login Credentials");
    console.log("---------------------------------");
    console.log("Super Admin → admin@yds.com / Admin@123");
    console.log("Manager     → manager@yds.com / Admin@123");
    console.log("Teacher     → teacher@yds.com / Admin@123");
    console.log("Student     → student@yds.com / Admin@123");
    console.log("---------------------------------");

    process.exit(0);
  } catch (error) {
    console.error("❌ SEED ERROR:", error);
    process.exit(1);
  }
};

seedDatabase();
