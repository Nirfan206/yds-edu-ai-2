const jwt = require("jsonwebtoken");
const User = require("../models/User.model");
const logger = require("../config/logger");
const AppError = require("../utils/AppError");

/**
 * Extract client IP safely
 */
const getClientIP = (req) => {
  return (
    req.headers["x-forwarded-for"] ||
    req.ip ||
    req.connection?.remoteAddress ||
    "unknown"
  );
};

/* ====================================================================
   🔐 AUTHENTICATE — Verify Token + Load User Safely
   ==================================================================== */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new AppError("Authentication token missing", 401));
    }

    const token = authHeader.split(" ")[1];

    // Decode token safely
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      logger.warn(`JWT verification failed: ${err.message}`);
      return next(new AppError("Invalid or expired token", 401));
    }

    // Load user with essential info only
    const user = await User.findById(decoded.userId)
      .select("-otp -password")
      .lean();

    if (!user) {
      return next(new AppError("User does not exist", 401));
    }

    if (user.isBlocked) {
      return next(new AppError("Your account has been blocked by admin", 403));
    }

    if (user.isActive === false) {
      return next(new AppError("Your account is inactive", 403));
    }

    // Attach req.user
    req.user = user;
    req.requestIP = getClientIP(req);

    // Set activeRole if not set or invalid
    if (!req.user.activeRole || !req.user.roles.includes(req.user.activeRole)) {
      req.user.activeRole = req.user.roles[0]; // Default to the first role
    }

    return next();
  } catch (error) {
    logger.error(`Auth middleware error: ${error.message}`);
    return next(new AppError("Authentication failed", 500));
  }
};

/* ====================================================================
   🔐 AUTHORIZE — Required Roles
   ==================================================================== */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    const userRoles = req.user.roles || [];
    const hasAccess = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasAccess) {
      return next(new AppError("Insufficient permissions for this action", 403));
    }

    return next();
  };
};

/* ====================================================================
   🏫 COLLEGE ACCESS CHECK — Data Isolation
   ==================================================================== */
const checkCollegeAccess = (req, res, next) => {
  try {
    const loggedIn = req.user;
    const requestedCollege =
      req.params.collegeId || req.body.collegeId || req.query.collegeId;

    // Super admins get full access
    if (loggedIn.roles.includes("SUPER_ADMIN")) {
      return next();
    }

    // If no collegeId provided → still allow (for general routes)
    if (!requestedCollege) {
      return next();
    }

    if (
      loggedIn.collegeId &&
      loggedIn.collegeId.toString() === requestedCollege.toString()
    ) {
      return next();
    }

    return next(new AppError("Access denied: College mismatch", 403));
  } catch (error) {
    logger.error(`College access error: ${error.message}`);
    return next(new AppError("Error validating college access", 500));
  }
};

/* ====================================================================
   🎭 ACTIVE ROLE SETTER — Prevent Fake Role Switching
   ==================================================================== */
const setActiveRole = (req, res, next) => {
  try {
    const requestedRole =
      req.headers["x-active-role"] || req.body.activeRole || null;

    if (!requestedRole || !req.user) {
      return next();
    }

    // Only allow roles that the user actually has
    if (req.user.roles.includes(requestedRole)) {
      req.user.activeRole = requestedRole;
    } else {
      logger.warn(`Attempted to set invalid active role: ${requestedRole} for user ${req.user.email}`);
    }

    return next();
  } catch (err) {
    logger.error(`SetActiveRole middleware error: ${err.message}`);
    return next();
  }
};

module.exports = {
  authenticate,
  authorize,
  checkCollegeAccess,
  setActiveRole,
};
