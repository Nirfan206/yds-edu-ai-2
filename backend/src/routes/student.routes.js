const express = require('express');
const router = express.Router();

const studentController = require('../controllers/student.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.use(authenticate);

/* ==============================
   STUDENT QUIZ ROUTES
================================ */
router.get('/quizzes', authorize('STUDENT'), studentController.getQuizzes);
router.get('/quizzes/:id', authorize('STUDENT'), studentController.getQuizById);
router.post('/quizzes/:id/start', authorize('STUDENT'), studentController.startQuizAttempt);
router.post('/quizzes/:attemptId/submit', authorize('STUDENT'), studentController.submitQuizAttempt);

module.exports = router;
