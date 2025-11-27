const mongoose = require("mongoose");

/* =====================================================================
   🗨️ MESSAGE SCHEMA (AI + RAG Enhanced)
   ===================================================================== */
const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
    },

    timestamp: {
      type: Date,
      default: Date.now,
    },

    /* ===============================================================
       📚 RAG Sources (vector-based document references)
       =============================================================== */
    sources: [
      {
        contentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Content",
        },
        chunk: String,
        relevanceScore: Number, // vector similarity
        chunkIndex: Number, // helpful for debugging & traceability
      },
    ],

    /* ===============================================================
       📊 AI metadata (optional)
       =============================================================== */
    aiMeta: {
      model: String,
      latencyMs: Number,
      tokensUsed: Number,
      confidence: Number,
    },
  },
  { _id: true }
);

/* =====================================================================
   💬 CHAT SCHEMA
   ===================================================================== */
const chatSchema = new mongoose.Schema(
  {
    /* ===============================================================
       👤 Student owning the chat
       =============================================================== */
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

    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      default: null,
    },

    unit: Number,

    /* ===============================================================
       🏷️ Chat Title
       Auto-generated from first message
       =============================================================== */
    title: {
      type: String,
      trim: true,
    },

    /* ===============================================================
       🗨️ Message list
       =============================================================== */
    messages: [messageSchema],

    /* ===============================================================
       📚 RAG Context Cache
       Content IDs used throughout conversation
       =============================================================== */
    contextContentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Content",
      },
    ],

    /* ===============================================================
       ⚡ Optimized Chat Metadata
       =============================================================== */
    lastMessage: {
      type: String,
      default: "",
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    aiAgentType: {
      type: String,
      enum: ["doubt_solver", "mentor", "notes", "quiz_generator", "coding_helper"],
      default: "doubt_solver",
    },
  },
  { timestamps: true }
);

/* =====================================================================
   ⚡ INDEXES FOR PERFORMANCE
   ===================================================================== */
chatSchema.index({ studentId: 1, updatedAt: -1 });
chatSchema.index({ collegeId: 1, subjectId: 1 });
chatSchema.index({ lastMessageAt: -1 });
chatSchema.index({ aiAgentType: 1 });
chatSchema.index({ isActive: 1 });

/* =====================================================================
   🔄 PRE-SAVE HOOK — AUTO-UPDATE lastMessage
   ===================================================================== */
chatSchema.pre("save", function (next) {
  if (this.messages?.length > 0) {
    const last = this.messages[this.messages.length - 1];
    this.lastMessage = last.content.substring(0, 200);
    this.lastMessageAt = last.timestamp;
  }
  next();
});

module.exports = mongoose.model("Chat", chatSchema);
