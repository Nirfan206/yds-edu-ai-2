const express = require("express");
const router = express.Router();

const managerController = require("../controllers/manager.controller");

const { authenticate, authorize } = require("../middlewares/auth.middleware");

const User = require('../models/User.model');
const Content = require('../models/Content.model');
const Subject = require('../models/Subject.model');

/* =========================================================
   🔐 PROTECTED ROUTES  
   All endpoints require authentication
========================================================= */
router.use(authenticate);

/* =========================================================
   📊 MANAGER DASHBOARD
   (Only College Manager & Super Admin)
========================================================= */
router.get(
  "/dashboard",
  authorize("COLLEGE_MANAGER", "SUPER_ADMIN"),
  async (req, res) => {
    try {
      const collegeId = req.user.collegeId;

      const [students, teachers, content, subjects] = await Promise.all([
        User.countDocuments({ collegeId, roles: 'STUDENT' }),
        User.countDocuments({ collegeId, roles: 'TEACHER' }),
        Content.countDocuments({ collegeId }),
        Subject.countDocuments({ collegeId }),
      ]);

      return res.json({
        success: true,
        data: {
          students,
          teachers,
          content,
          subjects,
        },
      });
    } catch (error) {
      console.error("Manager dashboard error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch dashboard data",
      });
    }
  }
);

/* =========================================================
   📊 CLASSROOM ANALYTICS (Teacher / Manager / Admin only)
========================================================= */

// List of active students (last 24 hrs)
router.get(
  "/active-students",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  managerController.getActiveStudents
);

// Student course-wise performance progress
router.get(
  "/student-progress",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  managerController.getStudentProgress
);

// AI-generated personalized learning recommendations
router.get(
  "/ai-recommendations",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  managerController.getAIRecommendations
);

/* =========================================================
   📚 ASSIGNMENTS  
   - Students can view their assigned assignments  
   - Teachers/Managers/Admin can create assignments
========================================================= */

// Get assignments (role logic handled in controller)
router.get("/assignments", managerController.getAssignments);

// Create assignment (restricted)
router.post(
  "/assignments",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  managerController.createAssignment
);

module.exports = router;
