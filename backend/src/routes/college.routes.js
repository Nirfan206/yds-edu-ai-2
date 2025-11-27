const express = require("express");
const router = express.Router();

const collegeController = require("../controllers/college.controller");

const { authenticate, authorize } = require("../middlewares/auth.middleware");

// All routes need authentication
router.use(authenticate);

// Routes
router.get("/", authorize("SUPER_ADMIN", "COLLEGE_MANAGER"), collegeController.getColleges);
router.get("/:id", authorize("SUPER_ADMIN", "COLLEGE_MANAGER"), collegeController.getCollegeById);
router.post("/", authorize("SUPER_ADMIN"), collegeController.createCollege);
router.put("/:id", authorize("SUPER_ADMIN", "COLLEGE_MANAGER"), collegeController.updateCollege);
router.get("/:id/stats", authorize("SUPER_ADMIN", "COLLEGE_MANAGER"), collegeController.getCollegeStats);

module.exports = router;
