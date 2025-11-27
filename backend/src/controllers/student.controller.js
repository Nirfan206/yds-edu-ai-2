const Quiz = require("../models/Quiz.model");
const QuizAttempt = require("../models/QuizAttempt.model");
const Analytics = require("../models/Analytics.model");

/* =====================================================================
   🟦 1. GET ALL QUIZZES (Role-based)
   ===================================================================== */
const getQuizzes = async (req, res) => {
  try {
    const { subjectId, status, page = 1, limit = 20 } = req.query;

    const query = { collegeId: req.user.collegeId };

    if (subjectId) query.subjectId = subjectId;
    if (status) query.status = status;

    /* ----------------------------
       STUDENTS SEE ONLY:
       - Published quizzes
       - Matching year/branch
       - AllowedStudents (or public)
       ---------------------------- */
    if (req.user.roles.includes("STUDENT")) {
      query.status = "published";
      query.$or = [
        { allowedStudents: req.user._id },
        { allowedStudents: { $size: 0 } },
        { year: req.user.studentData?.year },
        { branch: req.user.studentData?.branch },
      ];
    }

    const [quizzes, total] = await Promise.all([
      Quiz.find(query)
        .populate("subjectId", "name code")
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Quiz.countDocuments(query),
    ]);

    return res.json({
      success: true,
      data: quizzes,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get quizzes error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch quizzes",
    });
  }
};

/* =====================================================================
   🟦 2. GET QUIZ BY ID
   ===================================================================== */
const getQuizById = async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await Quiz.findById(id)
      .populate("subjectId", "name code")
      .populate("createdBy", "name email")
      .lean();

    if (!quiz)
      return res.status(404).json({ success: false, message: "Quiz not found" });

    if (
      quiz.collegeId.toString() !== req.user.collegeId?.toString() &&
      !req.user.roles.includes("SUPER_ADMIN")
    ) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    /* ----------------------------
       Shuffle for students only
       ---------------------------- */
    if (req.user.roles.includes("STUDENT")) {
      let questions = [...quiz.questions];

      if (quiz.settings?.shuffleQuestions) {
        questions = questions.sort(() => Math.random() - 0.5);
      }

      if (quiz.settings?.shuffleOptions) {
        questions = questions.map((q) => {
          if (q.type === "mcq" && q.options) {
            return {
              ...q,
              options: [...q.options].sort(() => Math.random() - 0.5),
            };
          }
          return q;
        });
      }

      quiz.questions = questions;
    }

    return res.json({ success: true, data: quiz });
  } catch (error) {
    console.error("Get quiz error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch quiz",
    });
  }
};

/* =====================================================================
   🟦 3. START QUIZ ATTEMPT
   ===================================================================== */
const startQuizAttempt = async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await Quiz.findById(id).lean();
    if (!quiz)
      return res.status(404).json({ success: false, message: "Quiz not found" });

    // Prevent students from retaking
    const exists = await QuizAttempt.findOne({
      quizId: id,
      studentId: req.user._id,
      status: { $in: ["in_progress", "completed"] },
    }).lean();

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Quiz already attempted",
        data: exists,
      });
    }

    const attempt = await QuizAttempt.create({
      quizId: id,
      studentId: req.user._id,
      collegeId: req.user.collegeId,
      startedAt: new Date(),
      status: "in_progress",
      deviceInfo: {
        userAgent: req.headers["user-agent"],
        platform: req.headers["platform"] || "unknown",
      },
      ipAddress: req.ip,
    });

    return res.json({ success: true, data: attempt });
  } catch (error) {
    console.error("Start quiz error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to start quiz",
    });
  }
};

/* =====================================================================
   🟥 SAFE ANSWER COMPARISON UTILITY
   ===================================================================== */
const isAnswerCorrect = (userAnswer, correctAnswer) => {
  if (correctAnswer == null) return false;

  // MCQ (string)
  if (typeof correctAnswer === "string") {
    return userAnswer === correctAnswer;
  }

  // Multi-select array
  if (Array.isArray(correctAnswer)) {
    if (!Array.isArray(userAnswer)) return false;
    return (
      userAnswer.length === correctAnswer.length &&
      userAnswer.every((x) => correctAnswer.includes(x))
    );
  }

  // Text-based answer
  if (typeof correctAnswer === "object") {
    return JSON.stringify(userAnswer) === JSON.stringify(correctAnswer);
  }

  return false;
};

/* =====================================================================
   🟦 4. SUBMIT QUIZ ATTEMPT (with cheating detection)
   ===================================================================== */
const submitQuizAttempt = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const { answers, cheatingEvents = [] } = req.body;

    const attempt = await QuizAttempt.findById(attemptId);
    if (!attempt)
      return res.status(404).json({ success: false, message: "Attempt not found" });

    if (attempt.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    // Already submitted?
    if (["completed", "disqualified"].includes(attempt.status)) {
      return res.status(400).json({
        success: false,
        message: "Quiz already submitted",
      });
    }

    const quiz = await Quiz.findById(attempt.quizId);
    if (!quiz)
      return res.status(404).json({ success: false, message: "Quiz not found" });

    let totalMarks = 0;
    let obtained = 0;

    const processedAnswers = quiz.questions.map((q, index) => {
      const correct = q.correctAnswer;
      const userAns = answers[index];

      const isCorrect = isAnswerCorrect(userAns, correct);
      const marks = isCorrect ? q.marks || 1 : 0;
      totalMarks += q.marks || 1;
      obtained += marks;

      return {
        questionId: q._id,
        answer: userAns,
        isCorrect,
        marksObtained: marks,
        timeSpent: userAns?.timeSpent || 0,
      };
    });

    // Cheating Score
    const cheatingScore = Math.min(100, cheatingEvents.length * 12);

    attempt.answers = processedAnswers;
    attempt.cheatingEvents = cheatingEvents;
    attempt.cheatingScore = cheatingScore;
    attempt.totalMarks = totalMarks;
    attempt.marksObtained = obtained;
    attempt.percentage = (obtained / totalMarks) * 100;
    attempt.submittedAt = new Date();
    attempt.timeSpent = Math.floor((attempt.submittedAt - attempt.startedAt) / 1000);

    attempt.status = cheatingScore > 50 ? "disqualified" : "completed";

    await attempt.save();

    // Analytics
    await Analytics.create({
      userId: req.user._id,
      collegeId: req.user.collegeId,
      type: "quiz_attempt",
      metadata: {
        quizId: quiz._id,
        subjectId: quiz.subjectId,
        marksObtained: obtained,
        totalMarks: totalMarks,
        percentage: attempt.percentage,
        cheatingScore: cheatingScore,
      },
    });

    return res.json({
      success: true,
      message: "Quiz submitted successfully",
      data: attempt,
    });
  } catch (error) {
    console.error("Submit quiz error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit quiz",
    });
  }
};

module.exports = {
  getQuizzes,
  getQuizById,
  startQuizAttempt,
  submitQuizAttempt,
};
