const rateLimit = require("express-rate-limit");

const skipSuperAdmin = (req, res) => {
  return req.user && req.user.roles && req.user.roles.includes("SUPER_ADMIN");
};

const authLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 5,
  message: "Too many authentication attempts from this IP, please try again after a minute.",
  skip: skipSuperAdmin,
});

const aiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 20,
  message: "Too many AI requests from this IP, please try again after a minute.",
  skip: skipSuperAdmin,
});

const analyticsLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 30,
  message: "Too many analytics requests from this IP, please try again after a minute.",
  skip: skipSuperAdmin,
});

module.exports = {
  authLimiter,
  aiLimiter,
  analyticsLimiter,
};
