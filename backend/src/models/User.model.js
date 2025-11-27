const mongoose = require("mongoose");

/* =========================================================
   📌 SUB-SCHEMAS (Clean & Reusable)
========================================================= */

// STUDENT DATA
const studentSchema = new mongoose.Schema(
  {
    rollNumber: { type: String, trim: true },
    year: Number,
    branch: String,
    semester: Number,
    subjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
      },
    ],
  },
  { _id: false }
);

// TEACHER DATA
const teacherSchema = new mongoose.Schema(
  {
    employeeId: String,
    department: String,
    subjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
      },
    ],
  },
  { _id: false }
);

// MANAGER DATA
const managerSchema = new mongoose.Schema(
  {
    permissions: [String],
  },
  { _id: false }
);

// OTP
const otpSchema = new mongoose.Schema(
  {
    code: String,
    expiresAt: Date,
  },
  { _id: false }
);

// ANALYTICS / USAGE DATA
const usageStatsSchema = new mongoose.Schema(
  {
    totalLogins: { type: Number, default: 0 },
    lastActive: Date,
    studyStreak: { type: Number, default: 0 },
    lastStudyDate: Date,
  },
  { _id: false }
);

/* =========================================================
   📌 MAIN USER SCHEMA
========================================================= */

const userSchema = new mongoose.Schema(
  {
    /* ---------------------------------------------------------
       🔐 AUTH
    --------------------------------------------------------- */
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
      select: false, // NEVER expose password
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: { type: String, trim: true },

    /* ---------------------------------------------------------
       🏷 ROLES
    --------------------------------------------------------- */
    roles: [
      {
        type: String,
        enum: [
          "SUPER_ADMIN",
          "COLLEGE_MANAGER",
          "TEACHER",
          "STUDENT",
          "EMPLOYEE",
          "CLIENT",
        ],
      },
    ],

    activeRole: {
      type: String,
      enum: [
        "SUPER_ADMIN",
        "COLLEGE_MANAGER",
        "TEACHER",
        "STUDENT",
        "EMPLOYEE",
        "CLIENT",
      ],
    },

    /* ---------------------------------------------------------
       🏫 COLLEGE LINK
    --------------------------------------------------------- */
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      index: true,
    },

    /* ---------------------------------------------------------
       🎓 STUDENT / TEACHER / MANAGER
    --------------------------------------------------------- */
    studentData: studentSchema,
    teacherData: teacherSchema,
    managerData: managerSchema,

    /* ---------------------------------------------------------
       🔑 OTP LOGIN
    --------------------------------------------------------- */
    otp: otpSchema,

    /* ---------------------------------------------------------
       📌 PROFILE STATUS
    --------------------------------------------------------- */
    profilePicture: String,
    isActive: { type: Boolean, default: true },

    lastLogin: Date,

    /* ---------------------------------------------------------
       📊 ANALYTICS
    --------------------------------------------------------- */
    usageStats: usageStatsSchema,
  },
  {
    timestamps: true,
  }
);

/* =========================================================
   ⚡ INDEXES (High performance queries)
========================================================= */

userSchema.index({ email: 1 });
userSchema.index({ collegeId: 1, email: 1 });
userSchema.index({ "studentData.rollNumber": 1, collegeId: 1 });
userSchema.index({ roles: 1 });
userSchema.index({ createdAt: -1 });

/* =========================================================
   📌 Virtuals & Computed Fields (if needed in future)
========================================================= */
// Example: full name formatting, derived role, etc.

module.exports = mongoose.model("User", userSchema);
