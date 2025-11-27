const express = require('express');
const router = express.Router();

const contentController = require('../controllers/content.controller');

const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');

// Require authentication for all content routes
router.use(authenticate);

/* =========================================================
   📚 CONTENT ROUTES
========================================================= */

// Get all content (filtered)
router.get('/', contentController.getAllContent);

// Get single content
router.get('/:id', contentController.getContent);

// Upload content (Teacher / Manager / Super Admin)
router.post(
  '/',
  authorize('TEACHER', 'COLLEGE_MANAGER', 'SUPER_ADMIN'),
  uploadSingle('file'),
  contentController.uploadContent
);

// Verify uploaded content
router.put(
  '/:id/verify',
  authorize('TEACHER', 'COLLEGE_MANAGER', 'SUPER_ADMIN'),
  contentController.verifyContent
);

// Delete content (Owner / Manager / Super Admin handled inside controller)
router.delete('/:id', contentController.deleteContent);

module.exports = router;
