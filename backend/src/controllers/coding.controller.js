const CodingSession = require("../models/CodingSession.model");
const Analytics = require("../models/Analytics.model");
const { chatCompletion } = require("../config/ai");

/* ====================================================================
   ⚙️ 1. MOCK COMPILER (Integrate Judge0 / Docker Sandbox Here)
   ==================================================================== */
const executeCode = async (code, language, input) => {
  // TODO: Replace with actual compiler
  return {
    output: "Mock output - integrate with real compiler",
    error: null,
    executionTime: 100,
    memoryUsed: 1024,
  };
};

/* ====================================================================
   🟩 2. CREATE CODING SESSION
   ==================================================================== */
const createCodingSession = async (req, res) => {
  try {
    const { title, problem, language } = req.body;

    if (!title || !problem) {
      return res.status(400).json({
        success: false,
        message: "Title and problem are required",
      });
    }

    const session = await CodingSession.create({
      userId: req.user._id,
      collegeId: req.user.collegeId,
      title,
      problem,
      language: language || "python",
      currentCode: problem?.template || "",
    });

    res.status(201).json({
      success: true,
      data: session,
    });
  } catch (error) {
    console.error("Create coding session error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create coding session",
    });
  }
};

/* ====================================================================
   🟨 3. GET CODING SESSIONS (Optimized)
   ==================================================================== */
const getCodingSessions = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const query = {
      $or: [
        { userId: req.user._id },
        { isPublic: true, collegeId: req.user.collegeId },
      ],
    };

    const [sessions, total] = await Promise.all([
      CodingSession.find(query)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean(),
      CodingSession.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: sessions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get coding sessions error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch coding sessions",
    });
  }
};

/* ====================================================================
   🟦 4. RUN CODE
   ==================================================================== */
const runCode = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { code, input } = req.body;

    const session = await CodingSession.findById(sessionId);
    if (!session || session.userId.toString() !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        message: "Session not found or unauthorized",
      });
    }

    // Run on compiler
    const result = await executeCode(code, session.language, input);

    session.submissions.push({
      code,
      language: session.language,
      input,
      output: result.output,
      error: result.error,
      executionTime: result.executionTime,
      memoryUsed: result.memoryUsed,
    });

    session.currentCode = code;
    await session.save();

    await Analytics.create({
      userId: req.user._id,
      collegeId: req.user.collegeId,
      type: "coding_session",
      metadata: {
        language: session.language,
        executionTime: result.executionTime,
      },
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error("Run code error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to run code",
    });
  }
};

/* ====================================================================
   🟥 5. SUBMIT CODE WITH TEST CASES
   ==================================================================== */
const submitCode = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { code } = req.body;

    const session = await CodingSession.findById(sessionId);
    if (!session || session.userId.toString() !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        message: "Session not found or unauthorized",
      });
    }

    if (!session.problem?.testCases?.length) {
      return res.status(400).json({
        success: false,
        message: "No test cases available",
      });
    }

    const testResults = [];
    let allPassed = true;

    for (const testCase of session.problem.testCases) {
      const result = await executeCode(code, session.language, testCase.input);

      // Normalize output
      const actual = result.output?.trim();
      const expected = testCase.expectedOutput?.trim();

      const passed = !result.error && actual === expected;

      testResults.push({
        input: testCase.input,
        expectedOutput: expected,
        actualOutput: actual,
        passed,
      });

      if (!passed) allPassed = false;
    }

    session.submissions.push({
      code,
      language: session.language,
      testCases: testResults,
      submittedAt: new Date(),
    });

    session.currentCode = code;
    await session.save();

    res.json({
      success: true,
      data: {
        allPassed,
        testResults,
      },
    });
  } catch (error) {
    console.error("Submit code error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit code",
    });
  }
};

/* ====================================================================
   🤖 6. AI CODING ASSISTANCE (Groq)
   ==================================================================== */
const getAIAssistance = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { prompt } = req.body;

    if (!prompt?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Prompt required",
      });
    }

    const session = await CodingSession.findById(sessionId);
    if (!session || session.userId.toString() !== req.user._id.toString()) {
      return res.status(404).json({
        success: false,
        message: "Session not found or unauthorized",
      });
    }

    const messages = [
      {
        role: "system",
        content: `You are an expert AI coding assistant. 
Help students understand logic, debug errors, and improve their ${session.language} code.
Return clean explanations + code examples.`,
      },
      {
        role: "user",
        content: `
Problem:
${session.problem?.description || "No description"}

Current Code:
${session.currentCode}

Question:
${prompt}
      `,
      },
    ];

    const response = await chatCompletion(messages, {
      temperature: 0.6,
      maxTokens: 1000,
    });

    session.aiAssistance.push({
      prompt,
      response,
      timestamp: new Date(),
    });

    await session.save();

    res.json({
      success: true,
      data: { response },
    });
  } catch (error) {
    console.error("AI assistance error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get AI assistance",
    });
  }
};

module.exports = {
  createCodingSession,
  getCodingSessions,
  runCode,
  submitCode,
  getAIAssistance,
};
