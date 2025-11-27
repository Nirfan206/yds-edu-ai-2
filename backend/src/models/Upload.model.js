const mongoose = require("mongoose");

const uploadSchema = new mongoose.Schema(
  {
    /* =============================================================
       Upload Owner (Teacher)
       ============================================================= */
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    teacherEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    /* =============================================================
       File Information
       ============================================================= */
    originalName: {
      type: String,
      required: true,
      trim: true,
    },

    path: {
      type: String,
      required: true,
    },

    fileUrl: {
      type: String,
      required: false,
    },

    fileKey: {
      type: String, // S3 internal key
      index: true,
    },

    /* =============================================================
       Mapping & Tagging
       ============================================================= */
    subject: {
      type: String,
      trim: true,
      index: true,
    },

    unit: {
      type: Number,
      min: 1,
      max: 20,
      index: true,
    },

    /* =============================================================
       Institutional Mapping
       ============================================================= */
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true,
    },

    /* =============================================================
       System Metadata
       ============================================================= */
    uploadedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

/* =============================================================
   🔥 Compound Index → Fast filtering for teacher uploads
   ============================================================= */
uploadSchema.index(
  { teacherId: 1, subject: 1, unit: 1 },
  { name: "teacher-subject-unit-index" }
);

/* =============================================================
   🔥 College + Subject + Unit Filter
   ============================================================= */
uploadSchema.index(
  { collegeId: 1, subject: 1, unit: 1 },
  { name: "college-subject-unit-index" }
);

/* =============================================================
   🔥 Text Search on File Name, Subject
   ============================================================= */
uploadSchema.index({
  originalName: "text",
  subject: "text",
});

module.exports = mongoose.model("Upload", uploadSchema);
