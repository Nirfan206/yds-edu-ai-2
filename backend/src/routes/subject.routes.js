const express = require('express');
const router = express.Router();

const subjectController = require('../controllers/subject.controller');

const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Authenticate all subject routes
router.use(authenticate);

/* ==============================
   GET ALL SUBJECTS (College Only)
================================ */
router.get('/', subjectController.getSubjects);

/* ==============================
   CREATE SUBJECT (Manager / Super Admin)
================================ */
router.post(
  '/',
  authorize('COLLEGE_MANAGER', 'SUPER_ADMIN'),
  subjectController.createSubject
);

/* ==============================
   UPDATE SUBJECT (Manager / Super Admin)
================================ */
router.put(
  '/:id',
  authorize('COLLEGE_MANAGER', 'SUPER_ADMIN'),
  subjectController.updateSubject
);

module.exports = router;
