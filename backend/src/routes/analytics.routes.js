const express = require("express");
const router = express.Router();

const analyticsController = require("../controllers/analytics.controller");

const {
  authenticate,
  authorize,
} = require("../middlewares/auth.middleware");

// Optional: rate limit analytics to avoid dashboard spamming
const {
  analyticsLimiter,
} = require("../middlewares/rateLimit.middleware");

// 🔐 Require login for all endpoints
router.use(authenticate);

/* =========================================================
   📊 STUDENT ANALYTICS (Teachers/Managers/SuperAdmins)
========================================================= */
router.get(
  "/student-usage",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  analyticsLimiter,
  analyticsController.getStudentUsage
);

/* =========================================================
   🤖 AI USAGE ANALYTICS
========================================================= */
router.get(
  "/ai-questions",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  analyticsLimiter,
  analyticsController.getAIQuestionTypes
);

/* =========================================================
   📉 WEAK SUBJECT ANALYSIS
========================================================= */
router.get(
  "/weak-subjects",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  analyticsLimiter,
  analyticsController.getWeakSubjects
);

/* =========================================================
   📝 QUIZ PERFORMANCE ANALYTICS
========================================================= */
router.get(
  "/quiz-marks",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  analyticsLimiter,
  analyticsController.getQuizMarks
);

/* =========================================================
   ⏱ TIME SPENT (Study Time Analytics)
========================================================= */
router.get(
  "/time-spent",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  analyticsLimiter,
  analyticsController.getTimeSpent
);

/* =========================================================
   🔥 STUDY STREAK TRACKER
========================================================= */
router.get(
  "/study-streak",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  analyticsLimiter,
  analyticsController.getStudyStreak
);

/* =========================================================
   📚 DIFFICULTY HEATMAP (Topic Weakness Graph)
========================================================= */
router.get(
  "/difficulty-heatmap",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  analyticsLimiter,
  analyticsController.getDifficultyHeatmap
);

module.exports = router;
