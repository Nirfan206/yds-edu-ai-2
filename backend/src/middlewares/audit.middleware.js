const AuditLog = require("../models/AuditLog.model");

/**
 * Enterprise-Grade Audit Logging Middleware
 * Logs safe and essential information AFTER the response is sent.
 */
const auditLog = (action, resource) => {
  return async (req, res, next) => {
    const startTime = Date.now();

    // Capture safe request snapshot
    const ip =
      req.headers["x-forwarded-for"] ||
      req.ip ||
      req.connection?.remoteAddress;

    const userId = req.user?._id;
    const collegeId = req.user?.collegeId;

    // Sanitize body: remove sensitive & large fields
    const sanitizeBody = (body) => {
      if (!body || typeof body !== "object") return undefined;

      const forbidden = ["password", "otp", "token", "file", "fileBuffer"];
      const copy = {};

      Object.keys(body).forEach((key) => {
        if (!forbidden.includes(key)) {
          if (typeof body[key] === "string" && body[key].length > 300) return;
          copy[key] = body[key];
        }
      });

      return copy;
    };

    const safeBody = sanitizeBody(req.body);
    const resourceId =
      req.params?.id || req.body?.id || req.body?._id || null;

    // Log AFTER response is completed
    res.on("finish", async () => {
      try {
        await AuditLog.create({
          userId,
          collegeId,
          action,
          resource,
          resourceId,
          statusCode: res.statusCode,
          responseTime: Date.now() - startTime + "ms",

          ipAddress: ip,
          userAgent: req.headers["user-agent"],

          details: {
            method: req.method,
            url: req.originalUrl,
            body: safeBody,
            query: req.query,
          },
        });
      } catch (err) {
        console.error("⚠️ Audit Log Error:", err.message);
      }
    });

    return next();
  };
};

module.exports = {
  auditLog,
};
