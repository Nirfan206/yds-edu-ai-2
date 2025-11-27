const Quiz = require("../models/Quiz.model");
const QuizAttempt = require("../models/QuizAttempt.model");
const Analytics = require("../models/Analytics.model");

/* =====================================================================
   🟦 1. CREATE QUIZ (Teacher / Manager / Admin)
   ===================================================================== */
const createQuiz = async (req, res) => {
  try {
    if (!["TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"].includes(req.user.activeRole)) {
      return res.status(403).json({
        success: false,
        message: "Only teachers or managers can create quizzes",
      });
    }

    const {
      title,
      description,
      subjectId,
      unit,
      questions,
      settings,
      year,
      branch,
      semester,
      allowedStudents,
    } = req.body;

    if (!title || !subjectId || !questions || !questions.length) {
      return res.status(400).json({
        success: false,
        message: "Title, subjectId, and questions are required",
      });
    }

    const quiz = await Quiz.create({
      title,
      description,
      collegeId: req.user.collegeId,
      subjectId,
      unit,
      createdBy: req.user._id,
      questions,
      settings,
      year,
      branch,
      semester,
      allowedStudents,
      status: "draft", // Default status
    });

    return res.status(201).json({
      success: true,
      message: "Quiz created successfully",
      data: quiz,
    });
  } catch (error) {
    console.error("Create quiz error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create quiz",
    });
  }
};

/* =====================================================================
   🟦 2. GET QUIZ ATTEMPTS (Teacher / Manager / Admin)
   ===================================================================== */
const getQuizAttempts = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId).lean();
    if (!quiz)
      return res.status(404).json({ success: false, message: "Quiz not found" });

    const sameCollege = quiz.collegeId.toString() === req.user.collegeId?.toString();
    const allowed =
      req.user._id.toString() === quiz.createdBy.toString() ||
      (req.user.roles.includes("COLLEGE_MANAGER") && sameCollege) ||
      req.user.roles.includes("SUPER_ADMIN");

    if (!allowed) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const attempts = await QuizAttempt.find({ quizId })
      .populate("studentId", "name email studentData")
      .sort({ submittedAt: -1 })
      .lean();

    return res.json({ success: true, data: attempts });
  } catch (error) {
    console.error("Get attempts error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch attempts",
    });
  }
};

/* =====================================================================
   🟦 3. UPDATE QUIZ (Only owner / manager / admin)
   ===================================================================== */
const updateQuiz = async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await Quiz.findById(id);
    if (!quiz)
      return res.status(404).json({ success: false, message: "Quiz not found" });

    const sameCollege = quiz.collegeId.toString() === req.user.collegeId?.toString();
    const allowed =
      quiz.createdBy.toString() === req.user._id.toString() ||
      (req.user.roles.includes("COLLEGE_MANAGER") && sameCollege) ||
      req.user.roles.includes("SUPER_ADMIN");

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    Object.keys(req.body).forEach((key) => {
      if (key !== "_id" && key !== "createdBy" && key !== "collegeId") {
        quiz[key] = req.body[key];
      }
    });

    await quiz.save();

    return res.json({
      success: true,
      message: "Quiz updated successfully",
      data: quiz,
    });
  } catch (error) {
    console.error("Update quiz error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update quiz",
    });
  }
};

/* =====================================================================
   🟦 4. PUBLISH QUIZ
   ===================================================================== */
const publishQuiz = async (req, res) => {
  try {
    const { id } = req.params;

    const quiz = await Quiz.findById(id);
    if (!quiz)
      return res.status(404).json({ success: false, message: "Quiz not found" });

    const sameCollege = quiz.collegeId.toString() === req.user.collegeId?.toString();
    const allowed =
      quiz.createdBy.toString() === req.user._id.toString() ||
      (req.user.roles.includes("COLLEGE_MANAGER") && sameCollege) ||
      req.user.roles.includes("SUPER_ADMIN");

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "Not allowed",
      });
    }

    quiz.status = "published";
    await quiz.save();

    return res.json({
      success: true,
      message: "Quiz published successfully",
      data: quiz,
    });
  } catch (error) {
    console.error("Publish quiz error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to publish quiz",
    });
  }
};

module.exports = {
  createQuiz,
  getQuizAttempts,
  updateQuiz,
  publishQuiz,
};
