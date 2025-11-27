const Subject = require("../models/Subject.model");
const User = require("../models/User.model");

/* ====================================================================
   🟦 1. GET ALL SUBJECTS (Filtered + College-based)
   ==================================================================== */
const getSubjects = async (req, res) => {
  try {
    const { year, branch, semester } = req.query;

    const query = { collegeId: req.user.collegeId };

    if (year) query.year = Number(year);
    if (branch) query.branch = branch;
    if (semester) query.semester = Number(semester);

    const subjects = await Subject.find(query)
      .populate("teacherId", "name email")
      .sort({ year: 1, semester: 1 })
      .lean();

    return res.json({ success: true, data: subjects });
  } catch (error) {
    console.error("Get subjects error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch subjects",
    });
  }
};

/* ====================================================================
   🟦 2. CREATE SUBJECT (Managers / Super Admin Only)
   ==================================================================== */
const createSubject = async (req, res) => {
  try {
    const isManager = req.user.roles.includes("COLLEGE_MANAGER");
    const isAdmin = req.user.roles.includes("SUPER_ADMIN");

    if (!isManager && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only managers or admins can create subjects",
      });
    }

    const { name, code, year, branch, semester, teacherId, units, credits } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: "Name and Code are required",
      });
    }

    // Prevent duplicate subject code inside same college
    const existing = await Subject.findOne({
      collegeId: req.user.collegeId,
      code: code.toUpperCase(),
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Subject code already exists in this college",
      });
    }

    // Validate teacher
    if (teacherId) {
      const teacher = await User.findOne({
        _id: teacherId,
        collegeId: req.user.collegeId,
        roles: { $in: ["TEACHER"] },
      });

      if (!teacher) {
        return res.status(400).json({
          success: false,
          message: "Invalid teacher ID or teacher not part of this college",
        });
      }
    }

    const subject = await Subject.create({
      name,
      code: code.toUpperCase(),
      collegeId: req.user.collegeId,
      year: Number(year),
      branch,
      semester: Number(semester),
      teacherId,
      units,
      credits,
    });

    return res.status(201).json({
      success: true,
      message: "Subject created successfully",
      data: subject,
    });
  } catch (error) {
    console.error("Create subject error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create subject",
    });
  }
};

/* ====================================================================
   🟦 3. UPDATE SUBJECT (Teacher/Manager/Admin with Permissions)
   ==================================================================== */
const updateSubject = async (req, res) => {
  try {
    const { id } = req.params;

    const subject = await Subject.findById(id);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    // Check college permission
    const sameCollege =
      subject.collegeId.toString() === req.user.collegeId?.toString();

    const isTeacher = req.user.roles.includes("TEACHER");
    const isManager = req.user.roles.includes("COLLEGE_MANAGER");
    const isAdmin = req.user.roles.includes("SUPER_ADMIN");

    // Teacher can edit **only assigned subject**
    const teacherOwnsSubject =
      isTeacher && subject.teacherId?.toString() === req.user._id.toString();

    const allowed =
      teacherOwnsSubject || (isManager && sameCollege) || isAdmin;

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
    }

    // Validate teacher assignment
    if (req.body.teacherId) {
      const teacher = await User.findOne({
        _id: req.body.teacherId,
        collegeId: req.user.collegeId,
        roles: { $in: ["TEACHER"] },
      });

      if (!teacher) {
        return res.status(400).json({
          success: false,
          message: "Invalid teacher ID",
        });
      }
    }

    // Safe update → block restricted fields
    const allowedFields = [
      "name",
      "year",
      "branch",
      "semester",
      "teacherId",
      "units",
      "credits",
    ];

    allowedFields.forEach((key) => {
      if (key in req.body) {
        subject[key] = req.body[key];
      }
    });

    await subject.save();

    return res.json({
      success: true,
      message: "Subject updated successfully",
      data: subject,
    });
  } catch (error) {
    console.error("Update subject error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update subject",
    });
  }
};

module.exports = {
  getSubjects,
  createSubject,
  updateSubject,
};
