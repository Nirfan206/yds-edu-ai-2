const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User.model");
const AuditLog = require("../models/AuditLog.model");

const { generateOTP, verifyOTP, getOTPExpiry } = require("../utils/otp");
const { sendOTP } = require("../config/email");

/* ====================================================================
   🔥 1. SEND OTP — ROLE VALIDATION + NEW STUDENT AUTO-CREATE
   ==================================================================== */
const sendOTPToEmail = async (req, res) => {
  try {
    const { email, role } = req.body;

    if (!email || !role) {
      return res.status(400).json({
        success: false,
        message: "Email and role are required",
      });
    }

    const lowerEmail = email.toLowerCase();
    let user = await User.findOne({ email: lowerEmail });

    // CASE 1: New student registering
    if (!user) {
      if (role !== "STUDENT") {
        return res.status(400).json({
          success: false,
          message: `This email is not registered as ${role}. Contact admin.`,
        });
      }

      const otp = generateOTP();
      const expiresAt = getOTPExpiry(10);

      user = await User.create({
        email: lowerEmail,
        name: lowerEmail.split("@")[0],
        roles: ["STUDENT"],
        activeRole: "STUDENT",
        otp: { code: otp, expiresAt },
        usageStats: {
          totalLogins: 0,
          lastActive: null,
          lastStudyDate: null,
        },
      });

      try {
        await sendOTP(lowerEmail, otp);
      } catch (err) {
        console.error("Email sending failed:", err.message);
      }

      return res.json({
        success: true,
        message: "OTP sent (new student account created)",
        otp: process.env.NODE_ENV === "development" ? otp : undefined,
        email: lowerEmail,
      });
    }

    // CASE 2: User exists but wrong role
    if (!user.roles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: `This email exists but is NOT registered as ${role}.`,
      });
    }

    // CASE 3: User exists & correct role → send OTP
    const otp = generateOTP();
    const expiresAt = getOTPExpiry(10);

    user.otp = { code: otp, expiresAt };
    await user.save();

    try {
      await sendOTP(lowerEmail, otp);
    } catch (err) {
      console.error("Email sending failed:", err.message);
    }

    return res.json({
      success: true,
      message: "OTP sent successfully",
      otp: process.env.NODE_ENV === "development" ? otp : undefined,
      email: lowerEmail,
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to send OTP",
    });
  }
};

/* ====================================================================
   🔥 2. VERIFY OTP & LOGIN
   ==================================================================== */
const verifyOTPAndLogin = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email & OTP required",
      });
    }

    const lowerEmail = email.toLowerCase();
    const user = await User.findOne({ email: lowerEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Validate OTP
    const valid = verifyOTP(otp, user.otp?.code, user.otp?.expiresAt);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    // OTP success → login
    user.otp = undefined;
    user.lastLogin = new Date();

    // Ensure usageStats
    user.usageStats = user.usageStats || {
      totalLogins: 0,
      lastActive: null,
      lastStudyDate: null,
    };

    user.usageStats.totalLogins += 1;
    user.usageStats.lastActive = new Date();
    await user.save();

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const publicUser = {
      _id: user._id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      activeRole: user.activeRole,
      collegeId: user.collegeId,
      profilePicture: user.profilePicture,
    };

    // Audit log
    await AuditLog.create({
      userId: user._id,
      collegeId: user.collegeId,
      action: "login",
      resource: "auth",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    return res.json({
      success: true,
      message: "Login successful",
      token,
      data: { token, user: publicUser },
    });
  } catch (err) {
    console.error("OTP Login error:", err);
    res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
};

/* ====================================================================
   🔥 3. PASSWORD LOGIN (ADMIN / MANAGER)
   ==================================================================== */
const loginWithPassword = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email & password required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: "Password login not enabled for this account",
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const publicUser = {
      _id: user._id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      activeRole: user.activeRole,
      collegeId: user.collegeId,
    };

    return res.json({
      success: true,
      message: "Password login successful",
      token,
      data: { token, user: publicUser },
    });
  } catch (err) {
    console.error("Password login error:", err);
    res.status(500).json({
      success: false,
      message: "Password login failed",
    });
  }
};

/* ====================================================================
   🔥 4. SWITCH ROLE
   ==================================================================== */
const switchRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!req.user.roles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have this role",
      });
    }

    req.user.activeRole = role;
    await req.user.save();

    res.json({
      success: true,
      message: "Role switched",
      data: { activeRole: role },
    });
  } catch (err) {
    console.error("Switch role error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to switch role",
    });
  }
};

/* ====================================================================
   🔥 5. GET CURRENT USER
   ==================================================================== */
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-otp -password")
      .populate("collegeId", "name code")
      .populate("studentData.subjects", "name code")
      .populate("teacherData.subjects", "name code");

    res.json({
      success: true,
      data: user,
    });
  } catch (err) {
    console.error("Get user error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load user",
    });
  }
};

/* ====================================================================
   🔥 6. LOGOUT
   ==================================================================== */
const logout = async (req, res) => {
  try {
    await AuditLog.create({
      userId: req.user?._id,
      collegeId: req.user?.collegeId,
      action: "logout",
      resource: "auth",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  } catch (e) {
    console.error("Logout audit failed:", e.message);
  }

  res.json({
    success: true,
    message: "Logout successful",
  });
};

/* ====================================================================
   🔥 EXPORT ALL FUNCTIONS (NO UNDEFINED EXPORTS)
   ==================================================================== */
module.exports = {
  sendOTPToEmail,
  verifyOTPAndLogin,
  loginWithPassword,
  switchRole,
  getCurrentUser,
  logout,
};
