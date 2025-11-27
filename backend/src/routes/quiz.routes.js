const express = require('express');
const router = express.Router();

const quizController = require('../controllers/quiz.controller');
const studentController = require('../controllers/student.controller');

const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.use(authenticate);

/* ==============================
   QUIZ MANAGEMENT (Teacher / Manager / Super Admin)
================================ */
router.post('/', authorize('TEACHER', 'COLLEGE_MANAGER', 'SUPER_ADMIN'), quizController.createQuiz);
router.put('/:id', authorize('TEACHER', 'COLLEGE_MANAGER', 'SUPER_ADMIN'), quizController.updateQuiz);
router.post('/:id/publish', authorize('TEACHER', 'COLLEGE_MANAGER', 'SUPER_ADMIN'), quizController.publishQuiz);
router.get('/:quizId/attempts', authorize('TEACHER', 'COLLEGE_MANAGER', 'SUPER_ADMIN'), quizController.getQuizAttempts);

/* ==============================
   QUIZ FETCH (Student)
================================ */
router.get('/', studentController.getQuizzes);
router.get('/:id', studentController.getQuizById);

/* ==============================
   STUDENT QUIZ ACTIONS
================================ */
router.post('/:id/start', authorize('STUDENT'), studentController.startQuizAttempt);
router.post('/:attemptId/submit', authorize('STUDENT'), studentController.submitQuizAttempt);

/* ==============================
   ANTI-CHEAT EVENT LOGGER
   Works for both sendBeacon + JSON
================================ */
router.post(
  '/anti-cheat',
  authorize('STUDENT'),
  async (req, res) => {
    try {
      let body = req.body;

      // Handle sendBeacon string payload
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          body = {};
        }
      }

      const { attemptId, eventType, details, event, time } = body;

      if (!attemptId) {
        return res.status(400).json({
          success: false,
          message: 'Attempt ID required',
        });
      }

      const QuizAttempt = require('../models/QuizAttempt.model');
      const attempt = await QuizAttempt.findById(attemptId);

      if (!attempt) {
        return res.json({
          success: true,
          message: 'Event logged (attempt not created yet)',
        });
      }

      if (attempt.studentId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized attempt access',
        });
      }

      const finalType = eventType || event || 'unknown';

      attempt.cheatingEvents.push({
        type: finalType,
        timestamp: new Date(time || Date.now()),
        details: details || finalType,
      });

      attempt.cheatingScore = Math.min(100, attempt.cheatingEvents.length * 10);

      await attempt.save();

      res.json({
        success: true,
        message: 'Event logged',
        data: { cheatingScore: attempt.cheatingScore },
      });
    } catch (error) {
      console.error('Anti-cheat error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to log cheating event',
      });
    }
  }
);

module.exports = router;
