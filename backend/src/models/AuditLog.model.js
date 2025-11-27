const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    /* ============================================================
       👤 User performing action
       ============================================================ */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    /* ============================================================
       🏫 College Scope (multitenancy isolation)
       ============================================================ */
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      index: true,
    },

    /* ============================================================
       📝 Action Type (expanded & standardized)
       ============================================================ */
    action: {
      type: String,
      required: true,
      enum: [
        // Authentication
        "login",
        "logout",

        // CRUD operations
        "create",
        "update",
        "delete",
        "view",

        // File operations
        "upload",
        "download",

        // Data operations
        "import",
        "export",
        "data_access",

        // Permissions & roles
        "assign_role",
        "change_permission",

        // Learning platform specific
        "quiz_attempt",
        "quiz_submit",
        "assignment_submit",
        "ai_query",
      ],
    },

    /* ============================================================
       📦 Resource being modified (e.g., "User", "Quiz", "Content")
       ============================================================ */
    resource: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
    },

    /* ============================================================
       🆔 Resource ID (optional)
       ============================================================ */
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    /* ============================================================
       🔍 Full details (flexible)
       ============================================================ */
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    /* ============================================================
       🌐 IP + Device Info
       ============================================================ */
    ipAddress: {
      type: String,
      default: null,
    },

    userAgent: {
      type: String,
      default: null,
    },

    // Optional: Geo or location tracking
    location: {
      type: Object,
      default: null, // Example: { city, country, lat, lon }
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

/* ============================================================
   📊 High-performance indexes for logs dashboard
   ============================================================ */
auditLogSchema.index({ collegeId: 1, timestamp: -1 });
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ resource: 1, timestamp: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
