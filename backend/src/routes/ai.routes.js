const express = require("express");
const router = express.Router();

const aiController = require("../controllers/ai.controller");

const { authenticate, authorize } = require("../middlewares/auth.middleware");

// Import correct limiter
const { aiLimiter } = require("../middlewares/rateLimit.middleware");

// 🔒 Protect all AI routes
router.use(authenticate);

/* =========================================================
   📌 DOUBT SOLVER (RAG Chat)
========================================================= */
router.post("/chat", aiLimiter, aiController.sendChatMessage);
router.get("/chat", aiController.getChatHistory);

/* =========================================================
   📌 AI QUIZ GENERATOR
========================================================= */
router.post(
  "/quiz/generate",
  authorize("TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"),
  aiLimiter,
  aiController.generateQuiz
);

/* =========================================================
   📌 AI NOTES GENERATOR
========================================================= */
router.post("/notes/generate", aiLimiter, aiController.generateNotes);

/* =========================================================
   📌 AI MENTOR
========================================================= */
router.get("/mentor", aiLimiter, aiController.getAIMentor);

module.exports = router;
