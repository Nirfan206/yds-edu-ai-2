const mongoose = require("mongoose");

/* =====================================================================
   📌 ANSWER SCHEMA (Supports MCQ / Multi-answer / Subjective)
   ===================================================================== */
const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    answer: mongoose.Schema.Types.Mixed, // string / array / boolean
    isCorrect: Boolean,

    marksObtained: {
      type: Number,
      default: 0,
    },

    timeSpent: {
      type: Number, // seconds spent on question
      default: 0,
    },

    attempts: {
      type: Number,
      default: 1,
    },

    flagged: {
      type: Boolean,
      default: false, // if student marked question for review
    },
  },
  { timestamps: true }
);

/* =====================================================================
   ⚠️ ANTI-CHEAT SCHEMA
   ===================================================================== */
const cheatingEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "tab_switch",
        "screen_blur",
        "device_change",
        "copy_paste",
        "right_click",
        "face_not_detected", // future webcam monitoring
        "multiple_faces_detected",
      ],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    details: String,
  },
  { timestamps: true }
);

/* =====================================================================
   📝 QUIZ ATTEMPT SCHEMA
   ===================================================================== */
const quizAttemptSchema = new mongoose.Schema(
  {
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
      index: true,
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true,
    },

    /* ===============================================================
       📌 ANSWERS
       =============================================================== */
    answers: [answerSchema],

    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    submittedAt: Date,

    timeSpent: {
      type: Number,
      default: 0,
    },

    /* ===============================================================
       📊 MARKS & PERFORMANCE
       =============================================================== */
    totalMarks: {
      type: Number,
      default: 0,
    },

    marksObtained: {
      type: Number,
      default: 0,
    },

    percentage: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["in_progress", "completed", "auto_submitted", "disqualified"],
      default: "in_progress",
      index: true,
    },

    /* ===============================================================
       🔐 ANTI-CHEAT
       =============================================================== */
    cheatingEvents: [cheatingEventSchema],

    cheatingScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    /* ===============================================================
       📟 DEVICE & NETWORK INFO
       =============================================================== */
    deviceInfo: {
      userAgent: String,
      platform: String,
      screenResolution: String,
      browser: String,
    },

    ipAddress: String,
  },
  {
    timestamps: true,
  }
);

/* =====================================================================
   ⚡ INDEXES FOR FAST LOOKUPS
   ===================================================================== */
quizAttemptSchema.index({ quizId: 1, studentId: 1 }, { unique: false });
quizAttemptSchema.index({ studentId: 1, createdAt: -1 });
quizAttemptSchema.index({ collegeId: 1, submittedAt: -1 });
quizAttemptSchema.index({ cheatingScore: -1 }); // For proctoring dashboard

/* =====================================================================
   🧠 PRE-SAVE HOOK → Auto-calc percentage
   ===================================================================== */
quizAttemptSchema.pre("save", function (next) {
  if (this.totalMarks > 0) {
    this.percentage = (this.marksObtained / this.totalMarks) * 100;
  }
  next();
});

/* =====================================================================
   🧠 METHOD: Calculate Cheating Score (extendable)
   ===================================================================== */
quizAttemptSchema.methods.calculateCheatingScore = function () {
  let score = 0;

  this.cheatingEvents.forEach((event) => {
    switch (event.type) {
      case "tab_switch":
      case "screen_blur":
        score += 10;
        break;
      case "copy_paste":
      case "right_click":
        score += 15;
        break;
      case "device_change":
        score += 25;
        break;
      case "multiple_faces_detected":
        score += 30;
        break;
      default:
        score += 5;
    }
  });

  this.cheatingScore = Math.min(100, score);
};

module.exports = mongoose.model("QuizAttempt", quizAttemptSchema);
