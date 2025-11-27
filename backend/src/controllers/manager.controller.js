const User = require("../models/User.model");
const QuizAttempt = require("../models/QuizAttempt.model");
const Analytics = require("../models/Analytics.model");
const Assignment = require("../models/Assignment.model");
const { chatCompletion } = require("../config/ai");

/* ====================================================================
   🔥 1. GET ACTIVE STUDENTS (FAST + ACCURATE)
   ==================================================================== */
const getActiveStudents = async (req, res) => {
  try {
    const { subjectId } = req.query;
    const collegeId = req.user.collegeId;

    // Get students in parallel
    const students = await User.find({
      collegeId,
      roles: { $in: ["STUDENT"] },
      ...(subjectId && { "studentData.subjects": subjectId }),
    })
      .select("name email studentData usageStats")
      .lean();

    if (!students.length) {
      return res.json({ success: true, data: [] });
    }

    const studentIds = students.map((s) => s._id);

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const recentActivity = await Analytics.find({
      collegeId,
      userId: { $in: studentIds },
      timestamp: { $gte: oneDayAgo },
    })
      .select("userId timestamp")
      .lean();

    // Group activities by userId
    const activityMap = {};
    recentActivity.forEach((a) => {
      if (!activityMap[a.userId]) activityMap[a.userId] = [];
      activityMap[a.userId].push(a.timestamp);
    });

    // Combine results
    const activeStudents = students.map((s) => {
      const activities = activityMap[s._id] || [];
      return {
        ...s,
        isActive: activities.length > 0,
        activityCount: activities.length,
        lastActivity:
          activities.length > 0
            ? activities.sort((a, b) => b - a)[0]
            : s.usageStats?.lastActive || null,
      };
    });

    res.json({ success: true, data: activeStudents });
  } catch (error) {
    console.error("Get active students error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch active students",
    });
  }
};

/* ====================================================================
   🔥 2. GET STUDENT PROGRESS
   ==================================================================== */
const getStudentProgress = async (req, res) => {
  try {
    const { studentId, subjectId } = req.query;

    // Security: student cannot access another student's progress
    if (
      req.user.activeRole === "STUDENT" &&
      studentId !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const collegeId = req.user.collegeId;

    // Get quiz attempts
    const attempts = await QuizAttempt.find({
      studentId,
      collegeId,
      status: "completed",
    })
      .populate("quizId", "subjectId title")
      .lean();

    const filtered = subjectId
      ? attempts.filter((a) => a.quizId?.subjectId?.toString() === subjectId)
      : attempts;

    const progress = {
      totalQuizzes: filtered.length,
      averageScore:
        filtered.length > 0
          ? filtered.reduce((s, a) => s + a.percentage, 0) / filtered.length
          : 0,
      completedAssignments: 0,
    };

    // Get assignments submitted by student
    const assignments = await Assignment.find({
      collegeId,
      "submissions.studentId": studentId,
    })
      .select("submissions")
      .lean();

    progress.completedAssignments = assignments.filter((a) =>
      a.submissions.some(
        (s) => s.studentId.toString() === studentId && s.status === "submitted"
      )
    ).length;

    res.json({ success: true, data: progress });
  } catch (error) {
    console.error("Get student progress error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch progress",
    });
  }
};

/* ====================================================================
   🔥 3. AI RECOMMENDATIONS (GROQ)
   ==================================================================== */
const getAIRecommendations = async (req, res) => {
  try {
    const { studentId } = req.query;

    const collegeId = req.user.collegeId;

    const student = await User.findById(studentId).lean();
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const [analytics, attempts] = await Promise.all([
      Analytics.find({ userId: studentId, collegeId })
        .sort({ timestamp: -1 })
        .limit(50)
        .lean(),

      QuizAttempt.find({
        studentId,
        collegeId,
        status: "completed",
      })
        .populate("quizId", "subjectId title")
        .lean(),
    ]);

    const avgScore =
      attempts.length > 0
        ? (
            attempts.reduce((s, a) => s + (a.percentage || 0), 0) /
            attempts.length
          ).toFixed(1)
        : 0;

    const prompt = `
Analyze this student's academic performance and generate detailed recommendations.

Student Name: ${student.name}
Total Activities: ${analytics.length}
Quiz Attempts: ${attempts.length}
Average Score: ${avgScore}%

Please include:

1. Weak areas to focus on  
2. Personalized study plan  
3. Unit-wise improvement tips  
4. Motivational guidance  
5. Suggested AI-generated notes or quiz practice  
`;

    const messages = [
      { role: "system", content: "You are an AI academic mentor." },
      { role: "user", content: prompt },
    ];

    const recommendation = await chatCompletion(messages, {
      temperature: 0.7,
      maxTokens: 1200,
    });

    res.json({
      success: true,
      data: {
        studentName: student.name,
        recommendations: recommendation,
      },
    });
  } catch (error) {
    console.error("Get AI recommendations error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get recommendations",
    });
  }
};

/* ====================================================================
   🔥 4. CREATE ASSIGNMENT (TEACHERS + ADMINS ONLY)
   ==================================================================== */
const createAssignment = async (req, res) => {
  try {
    if (!["TEACHER", "COLLEGE_MANAGER", "SUPER_ADMIN"].includes(req.user.activeRole)) {
      return res.status(403).json({
        success: false,
        message: "Only teachers or managers can create assignments",
      });
    }

    const {
      title,
      description,
      subjectId,
      unit,
      dueDate,
      maxMarks,
      assignmentCriteria,
      assignedTo,
    } = req.body;

    if (!title || !subjectId || !dueDate) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const assignment = await Assignment.create({
      title,
      description,
      collegeId: req.user.collegeId,
      subjectId,
      unit,
      createdBy: req.user._id,
      dueDate,
      maxMarks,
      assignmentCriteria: assignmentCriteria || {},
      assignedTo: assignedTo || [],
    });

    res.status(201).json({
      success: true,
      message: "Assignment created successfully",
      data: assignment,
    });
  } catch (error) {
    console.error("Create assignment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create assignment",
    });
  }
};

/* ====================================================================
   🔥 5. GET ASSIGNMENTS (Student < Teacher < Admin Access)
   ==================================================================== */
const getAssignments = async (req, res) => {
  try {
    const { subjectId, status } = req.query;

    const query = { collegeId: req.user.collegeId };

    if (subjectId) query.subjectId = subjectId;
    if (status) query.status = status;

    // Students only see their assignments
    if (req.user.activeRole === "STUDENT") {
      query.$or = [
        { assignedTo: req.user._id },
        { "assignmentCriteria.year": req.user.studentData?.year || null },
        { "assignmentCriteria.branch": req.user.studentData?.branch || null },
      ];
    }

    const assignments = await Assignment.find(query)
      .populate("subjectId", "name code")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: assignments });
  } catch (error) {
    console.error("Get assignments error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch assignments",
    });
  }
};

module.exports = {
  getActiveStudents,
  getStudentProgress,
  getAIRecommendations,
  createAssignment,
  getAssignments,
};
