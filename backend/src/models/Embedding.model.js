const mongoose = require("mongoose");

/* =====================================================================
   📌 EMBEDDING SCHEMA (Optimized for RAG + Multi-College Platforms)
   ===================================================================== */
const embeddingSchema = new mongoose.Schema(
  {
    /* -------------------------------------------------------------
       📄 SOURCE DOCUMENT MAPPING
       ------------------------------------------------------------- */
    docId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Upload", // Optional legacy model (still supported)
      index: true,
    },

    contentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Content",
      index: true,
    },

    /* -------------------------------------------------------------
       👨‍🏫 TEACHER INFORMATION — For Permissions & Analytics
       ------------------------------------------------------------- */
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

    /* -------------------------------------------------------------
       📘 ACADEMIC METADATA
       ------------------------------------------------------------- */
    subject: {
      type: String,
      trim: true,
      index: true,
    },

    unit: {
      type: Number,
      index: true,
    },

    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true,
    },

    /* -------------------------------------------------------------
       📖 RAW EXTRACTED TEXT (Useful for debug + manual retraining)
       ------------------------------------------------------------- */
    textExtracted: {
      type: String,
      default: "",
    },

    /* -------------------------------------------------------------
       🧠 EMBEDDING CHUNKS (RAG Vectors)
       ------------------------------------------------------------- */
    embeddings: [
      {
        chunk: {
          type: String,
          required: true,
        },

        embedding: {
          type: [Number],
          required: true,
        },

        startIndex: Number,
        endIndex: Number,

        relevanceScore: Number, // Useful for ranking / debug
      },
    ],

    /* -------------------------------------------------------------
       ⚡ PROCESSING STATUS
       ------------------------------------------------------------- */
    isProcessed: {
      type: Boolean,
      default: false,
      index: true,
    },

    embeddingVersion: {
      type: Number,
      default: 1, // Future-proofing: regenerate vectors easily
    },
  },
  {
    timestamps: true,
  }
);

/* =====================================================================
   ⚡ OPTIMIZED INDEXES FOR FAST SEARCH
   ===================================================================== */

// Quick lookup by teacher + subject + unit
embeddingSchema.index({ teacherId: 1, subject: 1, unit: 1 });

// Searching inside a single document
embeddingSchema.index({ contentId: 1, unit: 1 });

// College-level isolation (very important for multi-institute)
embeddingSchema.index({ collegeId: 1, subject: 1 });

// Full-text search fallback (optional)
embeddingSchema.index({ textExtracted: "text" });

/* =====================================================================
   🔄 CLEANUP HOOK — Prevent Storing Empty Embeddings
   ===================================================================== */
embeddingSchema.pre("save", function (next) {
  if (!this.embeddings || this.embeddings.length === 0) {
    this.isProcessed = false;
  }
  next();
});

module.exports = mongoose.model("Embedding", embeddingSchema);
