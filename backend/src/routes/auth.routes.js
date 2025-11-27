const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authLimiter } = require("../middlewares/rateLimit.middleware");

router.post("/send-otp", authLimiter, authController.sendOTPToEmail);
router.post("/verify-otp", authLimiter, authController.verifyOTPAndLogin);

router.post("/login-password", authLimiter, authController.loginWithPassword);

router.post("/switch-role", authenticate, authController.switchRole);

router.get("/me", authenticate, authController.getCurrentUser);

router.post("/logout", authenticate, authController.logout);

module.exports = router;
