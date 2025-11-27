const mongoose = require("mongoose");

/* =====================================================================
   📌 QUESTION SCHEMA (Supports RAG + Analytics + Anti-Cheat)
   ===================================================================== */
const questionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["mcq", "true_false", "short_answer", "long_answer"],
      default: "mcq",
    },

    /* ---------------------------------------------------------------
       📌 MCQ / MULTI ANSWER
       --------------------------------------------------------------- */
    options: {
      type: [String],
      validate: {
        validator: function (v) {
          if (this.type === "mcq" && (!v || v.length < 2)) {
            return false;
          }
          return true;
        },
        message: "MCQ must contain at least 2 options",
      },
    },

    correctAnswer: mongoose.Schema.Types.Mixed, // Flexible format

    explanation: {
      type: String,
      default: "",
    },

    marks: {
      type: Number,
      default: 1,
      min: 0,
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },

    unit: Number,
    topic: String,

    // 💡 For AI analytics
    tags: [String],
  },
  { timestamps: true }
);

/* =====================================================================
   📌 QUIZ SCHEMA (Supports Scheduling, Anti-Cheat, Access Control)
   ===================================================================== */
const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: String,

    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true,
    },

    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
      index: true,
    },

    unit: Number,

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    questions: [questionSchema],

    /* =================================================================
       ⚙️ SETTINGS (Exam behaviour + anti-cheating)
       ================================================================= */
    settings: {
      duration: Number, // minutes
      totalMarks: Number,
      passingMarks: Number,

      shuffleQuestions: { type: Boolean, default: true },
      shuffleOptions: { type: Boolean, default: true },

      showResults: { type: Boolean, default: true },
      allowReview: { type: Boolean, default: true },

      antiCheat: {
        enabled: { type: Boolean, default: true },
        blockTabSwitch: { type: Boolean, default: true },
        detectScreenBlur: { type: Boolean, default: true },
        trackDeviceChange: { type: Boolean, default: true },
        webcamMonitoring: { type: Boolean, default: false }, // future update
      },
    },

    /* =================================================================
       🗓 SCHEDULING
       ================================================================= */
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },

    scheduledAt: {
      type: Date,
      index: true,
    },

    expiresAt: {
      type: Date,
      index: true,
    },

    /* =================================================================
       🔐 ACCESS CONTROL (Multi College / Batch / Custom Access)
       ================================================================= */
    allowedStudents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    year: Number,
    branch: String,
    semester: Number,

    restrictMultipleAttempts: {
      type: Boolean,
      default: true,
    },

    maxAttempts: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
  }
);

/* =====================================================================
   ⚡ OPTIMIZED INDEXES FOR PERFORMANCE
   ===================================================================== */

quizSchema.index({ collegeId: 1, subjectId: 1, unit: 1 });
quizSchema.index({ createdBy: 1, status: 1 });
quizSchema.index({ status: 1, scheduledAt: 1 });
quizSchema.index({ "settings.totalMarks": 1 });
quizSchema.index({ year: 1, branch: 1, semester: 1 });

/* =====================================================================
   🧠 PRE HOOK — Auto calculate total marks if not provided
   ===================================================================== */
quizSchema.pre("save", function (next) {
  if (!this.settings.totalMarks && this.questions?.length > 0) {
    this.settings.totalMarks = this.questions.reduce(
      (sum, q) => sum + (q.marks || 1),
      0
    );
  }
  next();
});

module.exports = mongoose.model("Quiz", quizSchema);
