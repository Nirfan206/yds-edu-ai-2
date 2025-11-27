const express = require('express');
const router = express.Router();
const publicController = require('../controllers/public.controller');

// -----------------------------
// ROUTES
// -----------------------------
router.post("/doubt-solver", publicController.publicDoubtSolver);
router.post("/coding-lab", publicController.publicCodingLab);
router.post("/career-guidance", publicController.careerGuidance);
router.get("/quizzes", publicController.getPublicQuizzes);

module.exports = router;
