const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    /* =============================================================
       Subject Basic Info
       ============================================================= */
    name: {
      type: String,
      required: true,
      trim: true,
    },

    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    /* =============================================================
       College Mapping
       ============================================================= */
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true,
    },

    /* =============================================================
       Academic Mapping
       ============================================================= */
    year: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    branch: {
      type: String,
      required: true,
      trim: true,
    },

    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },

    /* =============================================================
       Teacher Mapping
       ============================================================= */
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    /* =============================================================
       Units (Structure for Notes + RAG)
       ============================================================= */
    units: [
      {
        number: {
          type: Number,
          required: true,
        },
        name: {
          type: String,
          required: true,
          trim: true,
        },
        description: String,
      },
    ],

    /* =============================================================
       Credits
       ============================================================= */
    credits: {
      type: Number,
      default: 3,
      min: 1,
      max: 6,
    },

    /* =============================================================
       Status
       ============================================================= */
    isActive: {
      type: Boolean,
      default: true,
      index: true, // Enables filtering for active/inactive subjects
    },
  },
  { timestamps: true }
);

/* =============================================================
   ⚡ Compound Indexes for Fast Academic Filtering
   ============================================================= */
subjectSchema.index(
  { collegeId: 1, year: 1, branch: 1, semester: 1 },
  { name: "college-academic-filter" }
);

/* =============================================================
   ⚡ Unique Index → Prevent Duplicate Subjects in Same College
   ============================================================= */
subjectSchema.index(
  { collegeId: 1, code: 1 },
  { unique: true, name: "unique-subject-per-college" }
);

/* =============================================================
   ⚡ Search Index for Name/Code
   ============================================================= */
subjectSchema.index({
  name: "text",
  code: "text",
});

/* =============================================================
   🧠 Pre-save Validation (units must be numbered correctly)
   ============================================================= */
subjectSchema.pre("save", function (next) {
  if (this.units && this.units.length > 0) {
    this.units.sort((a, b) => a.number - b.number);
  }
  next();
});

module.exports = mongoose.model("Subject", subjectSchema);
