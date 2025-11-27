// ------------------------------------------------------------
// ai.js (2025 Updated)
// Supports: OpenAI Responses API + Groq Chat API
// ------------------------------------------------------------

const OpenAI = require("openai");
const Groq = require("groq-sdk");
const logger = require('./logger'); // Import the logger

let openaiClient = null;
let groqClient = null;

// ------------------------------------------------------------
// 1️⃣ Load OpenAI Client (lazy loading)
// ------------------------------------------------------------
const loadOpenAI = () => {
  if (!process.env.OPENAI_API_KEY) {
    logger.error("OPENAI_API_KEY missing in .env");
    throw new Error("OPENAI_API_KEY missing in .env");
  }
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openaiClient;
};

// ------------------------------------------------------------
// 2️⃣ Load Groq Client (lazy loading)
// ------------------------------------------------------------
const loadGroq = () => {
  if (!process.env.GROQ_API_KEY) {
    logger.error("GROQ_API_KEY missing in .env");
    throw new Error("GROQ_API_KEY missing in .env");
  }
  if (!groqClient) {
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  return groqClient;
};

// ------------------------------------------------------------
// 3️⃣ Generate Embeddings (OpenAI only)
// ------------------------------------------------------------
const generateEmbedding = async (text) => {
  try {
    const openai = loadOpenAI();

    const res = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
    });

    return res.data[0].embedding;
  } catch (err) {
    logger.error("Embedding error:", err);
    throw new Error("Failed to generate embedding");
  }
};

// ------------------------------------------------------------
// 4️⃣ Unified AI Chat Completion (OpenAI first → Groq fallback)
// Renamed from aiResponse to chatCompletion
// ------------------------------------------------------------
const chatCompletion = async (messages, options = {}) => {
  const provider = process.env.AI_PROVIDER || "openai";

  try {
    // ------------------------------------------------------------
    // OpenAI (Chat Completion API)
    // ------------------------------------------------------------
    if (provider === "openai") {
      const openai = loadOpenAI();

      const response = await openai.chat.completions.create({
        model: options.model || "gpt-4o-mini",
        messages,
        ...options,
      });

      return response.choices[0].message.content;
    }

    // ------------------------------------------------------------
    // GROQ (Chat Completion API)
    // ------------------------------------------------------------
    const groq = loadGroq();

    const response = await groq.chat.completions.create({
      model: options.model || "mixtral-8x7b-32768",
      messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 2000,
    });

    return response.choices[0].message.content;
  } catch (err) {
    logger.error("AI Chat Completion Error:", err);
    throw new Error("AI service unavailable");
  }
};

module.exports = {
  chatCompletion,
  generateEmbedding,
};
