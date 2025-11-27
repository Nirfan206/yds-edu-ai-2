const express = require('express');
const router = express.Router();

const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  bulkUploadStudents,
  bulkUploadTeachers,
} = require('../controllers/user.controller');

const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { uploadCSV } = require('../middlewares/upload.middleware');

// All routes require authentication
router.use(authenticate);

/* ============================================================
   📌 BULK UPLOAD ROUTES  (Placed BEFORE :id to avoid conflict)
============================================================== */
router.post(
  '/bulk/students',
  authorize('COLLEGE_MANAGER', 'SUPER_ADMIN'),
  uploadCSV,
  bulkUploadStudents
);

router.post(
  '/bulk/teachers',
  authorize('COLLEGE_MANAGER', 'SUPER_ADMIN'),
  uploadCSV,
  bulkUploadTeachers
);

/* ============================================================
   📌 USER CRUD ROUTES
============================================================== */

// Get all users
router.get('/', getUsers);

// Create user (Manager/Admin only)
router.post(
  '/',
  authorize('SUPER_ADMIN', 'COLLEGE_MANAGER'),
  createUser
);

// Get user by ID
router.get('/:id', getUserById);

// Update user
router.put('/:id', updateUser);

module.exports = router;
