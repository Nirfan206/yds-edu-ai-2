const mongoose = require("mongoose");

/* =====================================================================
   📌 CONTENT SCHEMA (AI + LMS + RAG Optimized)
   ===================================================================== */
const contentSchema = new mongoose.Schema(
  {
    /* BASIC INFO */
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    type: {
      type: String,
      enum: ["notes", "pdf", "ppt", "video", "question_bank", "image", "text"],
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    /* FILE STORAGE */
    fileUrl: {
      type: String,
      required: true,
    },

    fileKey: {
      type: String, // S3 key for signed URL access
      index: true,
    },

    thumbnail: String,

    /* MAPPING */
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
      index: true,
    },

    year: Number,
    branch: String,
    semester: Number,

    /* UPLOADER */
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    /* ===============================================================
       📌 AI / RAG RELATED FIELDS
       =============================================================== */
    extractedText: {
      type: String,
      default: "",
    },

    embeddings: [
      {
        chunk: String,
        embedding: {
          type: [Number],
          index: false,
        },
        startIndex: Number,
        endIndex: Number,
        relevanceScore: Number,
      },
    ],

    isEmbedded: {
      type: Boolean,
      default: false,
      index: true,
    },

    embeddingVersion: {
      type: Number,
      default: 1, // helpful for future upgrades
    },

    /* ===============================================================
       🔐 ACCESS CONTROL
       =============================================================== */
    isPublic: {
      type: Boolean,
      default: false,
    },

    accessLevel: {
      type: String,
      enum: ["all", "year", "branch", "custom"],
      default: "all",
      index: true,
    },

    allowedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    /* ===============================================================
       📊 METADATA
       =============================================================== */
    fileSize: Number,
    mimeType: String,
    duration: Number, // For video
    pages: Number, // For PDF pages

    /* VERIFIED CONTENT */
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    verifiedAt: Date,
  },
  {
    timestamps: true,
  }
);

/* =====================================================================
   🔥 INDEX OPTIMIZATION FOR HIGH PERFORMANCE
   ===================================================================== */
contentSchema.index({ collegeId: 1, subjectId: 1, unit: 1 });
contentSchema.index({ uploadedBy: 1 });
contentSchema.index({ isVerified: 1 });
contentSchema.index({ isEmbedded: 1 });
contentSchema.index({ accessLevel: 1 });
contentSchema.index({ createdAt: -1 });

/* =====================================================================
   🔄 AUTO-UPDATE PAGES / DURATION BASED ON FILE TYPE
   ===================================================================== */
contentSchema.pre("save", function (next) {
  if (this.type !== "video") this.duration = undefined;
  if (this.type !== "pdf") this.pages = undefined;
  next();
});

/* =====================================================================
   🧠 VIRTUAL — GET SIGNED URL IF PRIVATE (Used in Controller)
   ===================================================================== */
contentSchema.virtual("isPrivate").get(function () {
  return !!this.fileKey;
});

module.exports = mongoose.model("Content", contentSchema);
