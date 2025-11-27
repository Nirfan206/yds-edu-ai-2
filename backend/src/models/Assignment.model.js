const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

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

    unit: {
      type: Number,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    /* ===============================================================
       🎯 Assignment Targeting
       - You can assign directly to users OR assign by criteria
       =============================================================== */
    assignedTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    assignmentCriteria: {
      year: Number,
      branch: String,
      semester: Number,
    },

    /* ===============================================================
       📅 Timeline
       =============================================================== */
    dueDate: {
      type: Date,
      index: true,
    },

    maxMarks: {
      type: Number,
      default: 100,
    },

    /* ===============================================================
       📎 Attachments (Teacher uploads)
       =============================================================== */
    attachments: [
      {
        name: String,
        url: String,
        type: String,
      },
    ],

    /* ===============================================================
       🏷️ Status
       =============================================================== */
    status: {
      type: String,
      enum: ["draft", "published", "closed"],
      default: "draft",
      index: true,
    },

    /* ===============================================================
       📤 Submissions by Students
       =============================================================== */
    submissions: [
      {
        studentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        fileUrl: String,
        submittedAt: Date,
        marks: Number,
        feedback: String,
        evaluatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        status: {
          type: String,
          enum: ["submitted", "graded", "returned"],
          default: "submitted",
        },
      },
    ],
  },
  { timestamps: true }
);

/* ===============================================================
   ⚡ Optimized Indexes for Dashboard & Filtering
   =============================================================== */
assignmentSchema.index({ collegeId: 1, subjectId: 1 });
assignmentSchema.index({ createdBy: 1 });
assignmentSchema.index({ status: 1 });
assignmentSchema.index({ dueDate: 1 });
assignmentSchema.index({ "submissions.studentId": 1 });

module.exports = mongoose.model("Assignment", assignmentSchema);
