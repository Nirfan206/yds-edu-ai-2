// ai.controller.js
// ------------------------------------------------------------
// MODELS
const Chat = require("../models/Chat.model");
const Content = require("../models/Content.model");
const Quiz = require("../models/Quiz.model");
const Analytics = require("../models/Analytics.model");

// RAG Retrieval System
const { answerDoubt } = require("../services/ai/doubtSolver.service");

// GROQ Client (Centralized)
const Groq = require("groq-sdk");
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// ------------------------------------------------------------
// Helper: GROQ Chat Wrapper
// ------------------------------------------------------------
const askGroq = async (messages, model = "mixtral-8x7b-32768") => {
  try {
    const resp = await groq.chat.completions.create({
      model,
      messages,
      temperature: 0.5,
      max_tokens: 1500,
    });

    return resp.choices?.[0]?.message?.content || "";
  } catch (err) {
    console.error("Groq Error:", err);
    throw new Error("Groq AI request failed");
  }
};

// ------------------------------------------------------------
// 1️⃣ Send Chat Message (RAG Pipeline)
// ------------------------------------------------------------
const sendChatMessage = async (req, res) => {
  try {
    const { message, chatId, subjectId, unit } = req.body;
    const studentId = req.user._id;
    const collegeId = req.user.collegeId;

    if (!message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    let chat;

    // Existing Chat
    if (chatId) {
      chat = await Chat.findOne({
        _id: chatId,
        studentId,
      });

      if (!chat) {
        return res.status(404).json({
          success: false,
          message: "Chat not found",
        });
      }
    }

    // New Chat
    else {
      chat = await Chat.create({
        studentId,
        collegeId,
        subjectId,
        unit,
        title: message.substring(0, 50),
        messages: [],
        contextContentIds: [],
      });
    }

    // Save user's message
    chat.messages.push({
      role: "user",
      content: message,
    });

    // ------------------------------
    // Run RAG AI Pipeline
    // ------------------------------
    const rag = await answerDoubt(message, studentId, collegeId, subjectId, unit);

    const aiAnswer = rag.answer || "I couldn't find the answer.";
    const sources = Array.isArray(rag.sources) ? rag.sources : [];

    // Save AI message
    chat.messages.push({
      role: "assistant",
      content: aiAnswer,
      sources,
    });

    // Deduplicate source IDs
    const newIds = sources.map((s) => s.contentId?.toString()).filter(Boolean);
    chat.contextContentIds = [...new Set([...chat.contextContentIds, ...newIds])];

    await chat.save();

    // Log analytics
    await Analytics.create({
      userId: studentId,
      collegeId,
      type: "chat_message",
      metadata: {
        subjectId,
        unit,
        topic: message.substring(0, 50),
      },
    });

    return res.json({
      success: true,
      data: {
        chat,
        answer: aiAnswer,
        sources,
        confidence: rag.confidence || null,
      },
    });
  } catch (error) {
    console.error("Send chat error:", error);
    res.status(500).json({
      success: false,
      message: "AI doubt solver failed",
    });
  }
};

// ------------------------------------------------------------
// 2️⃣ Chat History
// ------------------------------------------------------------
const getChatHistory = async (req, res) => {
  try {
    const { subjectId, unit, page = 1, limit = 20 } = req.query;

    const query = {
      studentId: req.user._id,
      collegeId: req.user.collegeId,
    };

    if (subjectId) query.subjectId = subjectId;
    if (unit) query.unit = Number(unit);

    const [chats, total] = await Promise.all([
      Chat.find(query)
        .populate("subjectId", "name code")
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Chat.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: chats,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Chat history error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load chat history",
    });
  }
};

// ------------------------------------------------------------
// 3️⃣ Generate Quiz (Groq AI)
// ------------------------------------------------------------
const generateQuiz = async (req, res) => {
  try {
    const { subjectId, unit, difficulty, numberOfQuestions, quizTitle } = req.body;

    const contents = await Content.find({
      collegeId: req.user.collegeId,
      subjectId,
      unit: Number(unit),
      isEmbedded: true,
    });

    if (!contents.length) {
      return res.status(400).json({
        success: false,
        message: "No content available for quiz.",
      });
    }

    const context = contents
      .map((c) => c.extractedText || c.description || c.title)
      .join("\n\n")
      .slice(0, 8000);

    const prompt = `
      Generate ${numberOfQuestions} ${difficulty} MCQs in VALID JSON array only. 
      No text outside JSON. API will parse directly.

      Content:
      ${context}
    `;

    const raw = await askGroq(
      [
        { role: "system", content: "Return ONLY a pure JSON array of MCQs." },
        { role: "user", content: prompt },
      ],
      "mixtral-8x7b-32768"
    );

    // Try extracting JSON
    let questions;
    try {
      const match = raw.match(/\[[\s\S]*\]/);
      questions = JSON.parse(match ? match[0] : raw);
    } catch (e) {
      console.error("❌ Quiz JSON Parse Error:", e);
      return res.status(500).json({
        success: false,
        message: "AI returned invalid quiz data",
      });
    }

    const quiz = await Quiz.create({
      title: quizTitle || `Quiz - Unit ${unit}`,
      collegeId: req.user.collegeId,
      subjectId,
      unit,
      createdBy: req.user._id,
      questions,
      settings: {
        duration: 60,
        totalMarks: questions.length,
        passingMarks: Math.ceil(questions.length * 0.4),
      },
      status: "draft",
    });

    res.json({
      success: true,
      message: "Quiz generated",
      data: quiz,
    });
  } catch (error) {
    console.error("Quiz error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate quiz",
    });
  }
};

// ------------------------------------------------------------
// 4️⃣ Generate Notes
// ------------------------------------------------------------
const generateNotes = async (req, res) => {
  try {
    const { subjectId, unit, noteType } = req.body;

    const contents = await Content.find({
      collegeId: req.user.collegeId,
      subjectId,
      unit: Number(unit),
      isEmbedded: true,
    });

    if (!contents.length) {
      return res.status(400).json({
        success: false,
        message: "No content found.",
      });
    }

    const context = contents
      .map((c) => c.extractedText || c.description || c.title)
      .join("\n\n")
      .slice(0, 8000);

    const prompt = `
      Generate ${noteType} academic notes.
      Use headings, bullet points, examples.
      Content:
      ${context}
    `;

    const notes = await askGroq(
      [
        { role: "system", content: "You create structured academic notes." },
        { role: "user", content: prompt },
      ],
      "mixtral-8x7b-32768"
    );

    await Analytics.create({
      userId: req.user._id,
      collegeId: req.user.collegeId,
      type: "notes_generated",
      metadata: { subjectId, unit, noteType },
    });

    res.json({
      success: true,
      data: { notes },
    });
  } catch (error) {
    console.error("Notes error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate notes",
    });
  }
};

// ------------------------------------------------------------
// 5️⃣ AI Mentor
// ------------------------------------------------------------
const getAIMentor = async (req, res) => {
  try {
    const studentId = req.user._id;
    const collegeId = req.user.collegeId;

    const analytics = await Analytics.find({
      userId: studentId,
      collegeId,
    })
      .sort({ timestamp: -1 })
      .limit(50);

    const topicCount = {};
    analytics.forEach((a) => {
      if (a.metadata?.topic) {
        topicCount[a.metadata.topic] = (topicCount[a.metadata.topic] || 0) + 1;
      }
    });

    const weakTopics = Object.entries(topicCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map((t) => t[0]);

    const prompt = `
      Student Weak Topics: ${weakTopics.join(", ")}

      Provide a personalized study mentor response including:
      - Study plan
      - Weak areas improvement tips
      - Unit-wise revision strategy
      - Exam preparation roadmap
    `;

    const guidance = await askGroq([
      { role: "system", content: "You are an AI Academic Mentor." },
      { role: "user", content: prompt },
    ]);

    res.json({
      success: true,
      data: {
        recommendations: guidance,
        weakTopics,
      },
    });
  } catch (error) {
    console.error("AI Mentor error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load AI mentor",
    });
  }
};

// ------------------------------------------------------------
module.exports = {
  sendChatMessage,
  getChatHistory,
  generateQuiz,
  generateNotes,
  getAIMentor,
};
