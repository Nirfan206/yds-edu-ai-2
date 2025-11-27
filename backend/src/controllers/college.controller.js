const College = require("../models/College.model");
const User = require("../models/User.model");
const Subject = require("../models/Subject.model");
const Content = require("../models/Content.model");

/* ====================================================================
   🔥 1. GET ALL COLLEGES (Super Admin → all | Others → own college)
   ==================================================================== */
const getColleges = async (req, res) => {
  try {
    const query = {};

    // Non-super admins see ONLY their college
    if (!req.user.roles.includes("SUPER_ADMIN")) {
      query._id = req.user.collegeId;
    }

    const colleges = await College.find(query)
      .populate("managerId", "name email")
      .lean();

    res.json({ success: true, data: colleges });
  } catch (error) {
    console.error("Get colleges error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch colleges" });
  }
};

/* ====================================================================
   🔥 2. GET COLLEGE BY ID (Access Restricted)
   ==================================================================== */
const getCollegeById = async (req, res) => {
  try {
    const { id } = req.params;

    const college = await College.findById(id)
      .populate("managerId", "name email")
      .lean();

    if (!college) {
      return res.status(404).json({ success: false, message: "College not found" });
    }

    // Access only allowed for:
    // - SUPER_ADMIN
    // - College Manager of that college
    // - Users belonging to the same college
    if (
      !req.user.roles.includes("SUPER_ADMIN") &&
      college._id.toString() !== req.user.collegeId?.toString()
    ) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    res.json({ success: true, data: college });
  } catch (error) {
    console.error("Get college error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch college" });
  }
};

/* ====================================================================
   🔥 3. CREATE COLLEGE (Super Admin Only)
   ==================================================================== */
const createCollege = async (req, res) => {
  try {
    if (!req.user.roles.includes("SUPER_ADMIN")) {
      return res.status(403).json({
        success: false,
        message: "Only super admins can create colleges",
      });
    }

    const { name, code, address, contact, managerId, settings } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: "Name and code are required",
      });
    }

    // Check for duplicate college code
    const existing = await College.findOne({ code: code.toUpperCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "College code already exists",
      });
    }

    // Validate manager existence
    if (managerId) {
      const manager = await User.findById(managerId);
      if (!manager) {
        return res.status(400).json({
          success: false,
          message: "Invalid manager ID",
        });
      }
    }

    const college = await College.create({
      name,
      code: code.toUpperCase(),
      address,
      contact,
      managerId: managerId || null,
      settings,
    });

    // Update manager's role & collegeId
    if (managerId) {
      await User.findByIdAndUpdate(managerId, {
        collegeId: college._id,
        $addToSet: { roles: "COLLEGE_MANAGER" },
      });
    }

    res.status(201).json({
      success: true,
      message: "College created successfully",
      data: college,
    });
  } catch (error) {
    console.error("Create college error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create college",
    });
  }
};

/* ====================================================================
   🔥 4. UPDATE COLLEGE (Super Admin + Assigned Manager)
   ==================================================================== */
const updateCollege = async (req, res) => {
  try {
    const { id } = req.params;
    const college = await College.findById(id);

    if (!college) {
      return res.status(404).json({ success: false, message: "College not found" });
    }

    const isSuperAdmin = req.user.roles.includes("SUPER_ADMIN");
    const isManager =
      req.user.roles.includes("COLLEGE_MANAGER") &&
      college.managerId?.toString() === req.user._id.toString();

    if (!isSuperAdmin && !isManager) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
    }

    const allowedFields = ["name", "address", "contact", "settings", "managerId"];

    for (const key of Object.keys(req.body)) {
      if (allowedFields.includes(key)) college[key] = req.body[key];
    }

    await college.save();

    res.json({
      success: true,
      message: "College updated successfully",
      data: college,
    });
  } catch (error) {
    console.error("Update college error:", error);
    res.status(500).json({ success: false, message: "Failed to update college" });
  }
};

/* ====================================================================
   🔥 5. COLLEGE STATISTICS (Students, Teachers, Subjects, Content)
   ==================================================================== */
const getCollegeStats = async (req, res) => {
  try {
    const { id } = req.params;
    const collegeId = id || req.user.collegeId;

    const [students, teachers, subjects, content] = await Promise.all([
      User.countDocuments({ collegeId, roles: { $in: ["STUDENT"] } }),
      User.countDocuments({ collegeId, roles: { $in: ["TEACHER"] } }),
      Subject.countDocuments({ collegeId }),
      Content.countDocuments({ collegeId }),
    ]);

    res.json({
      success: true,
      data: { students, teachers, subjects, content },
    });
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch statistics",
    });
  }
};

module.exports = {
  getColleges,
  getCollegeById,
  createCollege,
  updateCollege,
  getCollegeStats,
};
