const mongoose = require("mongoose");

/* =====================================================================
   🧪 CODE SUBMISSION SCHEMA (Enhanced)
   ===================================================================== */
const codeSubmissionSchema = new mongoose.Schema(
  {
    code: String,

    language: {
      type: String,
      enum: ["c", "python", "java", "javascript", "html", "css", "sql"],
      required: true,
    },

    input: String,
    output: String,
    error: String,

    executionTime: Number,
    memoryUsed: Number,

    /* Test case evaluation */
    testCases: [
      {
        input: String,
        expectedOutput: String,
        actualOutput: String,
        passed: Boolean,
      },
    ],

    status: {
      type: String,
      enum: ["success", "failed", "error"],
      default: "success",
    },

    /* AI feedback for submission */
    aiFeedback: {
      suggestion: String,
      confidence: Number,
    },

    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/* =====================================================================
   🔥 CODING SESSION SCHEMA
   ===================================================================== */
const codingSessionSchema = new mongoose.Schema(
  {
    /* User who owns the session */
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      index: true,
    },

    /* Title + meta */
    title: {
      type: String,
      trim: true,
    },

    /* Problem details */
    problem: {
      title: String,
      description: String,

      difficulty: {
        type: String,
        enum: ["easy", "medium", "hard"],
      },

      category: {
        type: String,
        enum: ["dsa", "algorithms", "sql", "web", "general"],
        index: true,
      },

      testCases: [
        {
          input: String,
          expectedOutput: String,
          isHidden: { type: Boolean, default: false },
        },
      ],

      constraints: String,

      examples: [
        {
          input: String,
          output: String,
          explanation: String,
        },
      ],
    },

    /* Language for compiler */
    language: {
      type: String,
      enum: ["c", "python", "java", "javascript", "html", "css", "sql"],
      default: "python",
    },

    /* User submissions over time */
    submissions: [codeSubmissionSchema],

    /* Current editor code */
    currentCode: {
      type: String,
      default: "",
    },

    /* Public session visibility */
    isPublic: {
      type: Boolean,
      default: false,
    },

    /* AI Assistance History (RAG + GPT + Code Helper) */
    aiAssistance: [
      {
        prompt: String,
        response: String,
        agentType: {
          type: String,
          enum: ["debug", "optimize", "explain", "hint", "rewrite"],
          default: "explain",
        },
        tokensUsed: Number,
        model: String,
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

/* =====================================================================
   ⚡ INDEX OPTIMIZATION
   ===================================================================== */
codingSessionSchema.index({ userId: 1, updatedAt: -1 });
codingSessionSchema.index({ collegeId: 1 });
codingSessionSchema.index({ "problem.category": 1 });
codingSessionSchema.index({ isPublic: 1 });

/* =====================================================================
   🔄 AUTO UPDATE LAST CODE SNAPSHOT
   ===================================================================== */
codingSessionSchema.pre("save", function (next) {
  if (this.submissions?.length > 0) {
    const last = this.submissions[this.submissions.length - 1];

    // If last submission has code → keep editor synced
    if (last.code) {
      this.currentCode = last.code;
    }
  }
  next();
});

module.exports = mongoose.model("CodingSession", codingSessionSchema);
