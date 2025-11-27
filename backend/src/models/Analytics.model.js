const mongoose = require("mongoose");

const analyticsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true,
    },

    type: {
      type: String,
      required: true,
      enum: [
        "login",
        "content_view",
        "quiz_attempt",
        "chat_message",
        "coding_session",
        "notes_generated",
        "assignment_submitted",
        "ai_recommendation",
      ],
    },

    /* 
     ===================================================================
     📌 FLEXIBLE METADATA OBJECT
     - Accepts ANY dynamic key/value
     - Safe & scalable
     - Prevents schema crashes
     ===================================================================
    */
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

/* ===================================================================
   📌 OPTIMIZED INDEXES FOR ANALYTICS DASHBOARD SPEED
   =================================================================== */
analyticsSchema.index({ collegeId: 1, type: 1, timestamp: -1 });
analyticsSchema.index({ userId: 1, timestamp: -1 });
analyticsSchema.index({ type: 1, timestamp: -1 });
analyticsSchema.index({ collegeId: 1, userId: 1, timestamp: -1 });

module.exports = mongoose.model("Analytics", analyticsSchema);
