const User = require("../models/User.model");
const College = require("../models/College.model");
const { hashPassword } = require("../config/encryption");
const { parseCSV, validateStudentCSV, validateTeacherCSV } = require("../utils/csvParser");

/* =====================================================================
   🟦 1. GET USERS (with role/search/college filtering)
   ===================================================================== */
const getUsers = async (req, res) => {
  try {
    const { role, collegeId, search, page = 1, limit = 20 } = req.query;

    const query = {};

    // SUPER ADMIN → can view any college
    if (req.user.roles.includes("SUPER_ADMIN")) {
      if (collegeId) query.collegeId = collegeId;
    } else {
      query.collegeId = req.user.collegeId;
    }

    // Filter users by role
    if (role) query.roles = { $in: [role] };

    // Search by name/email
    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [{ name: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-otp")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean(),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch users" });
  }
};

/* =====================================================================
   🟦 2. GET USER BY ID (Access restricted by college & role)
   ===================================================================== */
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id)
      .select("-otp -password")
      .populate("collegeId", "name code")
      .populate("studentData.subjects", "name code")
      .populate("teacherData.subjects", "name code")
      .lean();

    if (!user)
      return res.status(404).json({ success: false, message: "User not found" });

    // Non-admin cannot access users from other colleges
    if (
      !req.user.roles.includes("SUPER_ADMIN") &&
      user.collegeId?._id.toString() !== req.user.collegeId?.toString()
    ) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch user" });
  }
};

/* =====================================================================
   🟦 3. CREATE USER (Admins / College Managers)
   ===================================================================== */
const createUser = async (req, res) => {
  try {
    const { email, name, roles = [], collegeId, studentData, teacherData } =
      req.body;

    // Only SUPER_ADMIN or COLLEGE_MANAGER can create
    const isManager = req.user.roles.includes("COLLEGE_MANAGER");
    const isAdmin = req.user.roles.includes("SUPER_ADMIN");

    if (!isManager && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
    }

    // Decide final college
    const finalCollegeId = isAdmin ? collegeId : req.user.collegeId;

    if (!finalCollegeId) {
      return res
        .status(400)
        .json({ success: false, message: "collegeId is required" });
    }

    // Validate roles
    const validRoles = ["STUDENT", "TEACHER", "COLLEGE_MANAGER"];
    const filteredRoles = roles.filter((r) => validRoles.includes(r));

    if (filteredRoles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one valid role must be provided",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      // Add new roles
      existingUser.roles = [...new Set([...existingUser.roles, ...filteredRoles])];

      if (studentData) {
        existingUser.studentData = {
          ...existingUser.studentData,
          ...studentData,
        };
      }

      if (teacherData) {
        existingUser.teacherData = {
          ...existingUser.teacherData,
          ...teacherData,
        };
      }

      existingUser.collegeId = finalCollegeId;

      await existingUser.save();

      return res.json({
        success: true,
        message: "User updated with new roles",
        data: existingUser,
      });
    }

    // Create new user
    const user = await User.create({
      email: email.toLowerCase(),
      name,
      roles: filteredRoles,
      activeRole: filteredRoles[0],
      collegeId: finalCollegeId,
      studentData,
      teacherData,
    });

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user,
    });
  } catch (error) {
    console.error("Create user error:", error);
    res.status(500).json({ success: false, message: "Failed to create user" });
  }
};

/* =====================================================================
   🟦 4. UPDATE USER (Self, Manager of same college, Admin)
   ===================================================================== */
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const user = await User.findById(id);
    if (!user)
      return res.status(404).json({ success: false, message: "User not found" });

    const isOwner = req.user._id.toString() === user._id.toString();
    const isManager = req.user.roles.includes("COLLEGE_MANAGER");
    const isAdmin = req.user.roles.includes("SUPER_ADMIN");

    const sameCollege =
      user.collegeId?.toString() === req.user.collegeId?.toString();

    if (!isOwner && !isManager && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "No permission to update this user",
      });
    }

    if (isManager && !sameCollege && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Cannot update user from another college",
      });
    }

    // Block unsafe fields
    const blocked = ["email", "_id", "password", "otp"];
    blocked.forEach((f) => delete updates[f]);

    // Apply updates
    Object.assign(user, updates);
    await user.save();

    res.json({
      success: true,
      message: "User updated successfully",
      data: user,
    });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({ success: false, message: "Failed to update user" });
  }
};

/* =====================================================================
   🟦 5. BULK UPLOAD STUDENTS (CSV)
   ===================================================================== */
const bulkUploadStudents = async (req, res) => {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ success: false, message: "CSV file is required" });

    const rows = await parseCSV(req.file.buffer);
    const validation = validateStudentCSV(rows);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "CSV validation failed",
        errors: validation.errors,
      });
    }

    const collegeId = req.user.collegeId;
    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      try {
        const email = r.email.toLowerCase();
        const existing = await User.findOne({ email });

        if (existing) {
          existing.name = r.name;
          existing.collegeId = collegeId;

          if (!existing.roles.includes("STUDENT"))
            existing.roles.push("STUDENT");

          existing.studentData = {
            rollNumber: r.rollNumber,
            year: Number(r.year),
            branch: r.branch,
            semester: Number(r.semester),
          };

          await existing.save();
          results.updated++;
        } else {
          await User.create({
            email,
            name: r.name,
            roles: ["STUDENT"],
            activeRole: "STUDENT",
            collegeId,
            studentData: {
              rollNumber: r.rollNumber,
              year: Number(r.year),
              branch: r.branch,
              semester: Number(r.semester),
            },
          });
          results.created++;
        }
      } catch (err) {
        results.errors.push(`Row ${i + 2}: ${err.message}`);
      }
    }

    res.json({
      success: true,
      message: "Bulk upload completed",
      data: results,
    });
  } catch (error) {
    console.error("Bulk upload error:", error);
    res.status(500).json({ success: false, message: "Bulk upload failed" });
  }
};

/* =====================================================================
   🟦 6. BULK UPLOAD TEACHERS (CSV)
   ===================================================================== */
const bulkUploadTeachers = async (req, res) => {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ success: false, message: "CSV file is required" });

    const rows = await parseCSV(req.file.buffer);
    const validation = validateTeacherCSV(rows);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "CSV validation failed",
        errors: validation.errors,
      });
    }

    const collegeId = req.user.collegeId;
    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      try {
        const email = r.email.toLowerCase();
        const existing = await User.findOne({ email });

        if (existing) {
          existing.name = r.name;
          existing.collegeId = collegeId;

          if (!existing.roles.includes("TEACHER"))
            existing.roles.push("TEACHER");

          existing.teacherData = {
            employeeId: r.employeeId,
            department: r.department,
          };

          await existing.save();
          results.updated++;
        } else {
          await User.create({
            email,
            name: r.name,
            roles: ["TEACHER"],
            activeRole: "TEACHER",
            collegeId,
            teacherData: {
              employeeId: r.employeeId,
              department: r.department,
            },
          });
          results.created++;
        }
      } catch (err) {
        results.errors.push(`Row ${i + 2}: ${err.message}`);
      }
    }

    res.json({
      success: true,
      message: "Bulk upload completed",
      data: results,
    });
  } catch (error) {
    console.error("Bulk upload error:", error);
    res.status(500).json({ success: false, message: "Bulk upload failed" });
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  bulkUploadStudents,
  bulkUploadTeachers,
};
