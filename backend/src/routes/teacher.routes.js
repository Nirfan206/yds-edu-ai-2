const express = require('express');
const router = express.Router();

const teacherController = require('../controllers/teacher.controller');

const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');

/* ============================================================
   📌 UPLOAD MATERIAL (Teacher / Manager)
============================================================== */
router.post(
  '/upload-material',
  authenticate,
  authorize('TEACHER', 'COLLEGE_MANAGER'),
  uploadSingle('file'),
  teacherController.uploadMaterial
);

/* ============================================================
   📌 MANUAL EMBEDDING PROCESS
============================================================== */
router.post(
  '/content/:id/process-embedding',
  authenticate,
  authorize('TEACHER', 'COLLEGE_MANAGER'),
  teacherController.processEmbedding
);

module.exports = router;
