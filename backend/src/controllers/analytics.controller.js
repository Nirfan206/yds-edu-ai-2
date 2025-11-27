const Analytics = require('../models/Analytics.model');
const User = require('../models/User.model');
const QuizAttempt = require('../models/QuizAttempt.model');
const Chat = require('../models/Chat.model');

// Get student usage analytics
const getStudentUsage = async (req, res) => {
  try {
    const { studentId, startDate, endDate } = req.query;
    const query = {
      userId: studentId || req.user._id,
      collegeId: req.user.collegeId,
    };

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const analytics = await Analytics.find(query).sort({ timestamp: -1 });

    // Group by type
    const byType = {};
    analytics.forEach(a => {
      if (!byType[a.type]) {
        byType[a.type] = [];
      }
      byType[a.type].push(a);
    });

    res.json({
      success: true,
      data: {
        total: analytics.length,
        byType,
        analytics,
      },
    });
  } catch (error) {
    console.error('Get student usage error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
};

// Get AI question types analytics
const getAIQuestionTypes = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {
      collegeId: req.user.collegeId,
      type: 'chat_message',
    };

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const chats = await Chat.find(query);
    
    // Analyze question topics
    const topics = {};
    chats.forEach(chat => {
      chat.messages.forEach(msg => {
        if (msg.role === 'user') {
          const topic = msg.content.substring(0, 50);
          topics[topic] = (topics[topic] || 0) + 1;
        }
      });
    });

    res.json({
      success: true,
      data: {
        totalQuestions: chats.reduce((sum, c) => sum + c.messages.filter(m => m.role === 'user').length, 0),
        topics,
      },
    });
  } catch (error) {
    console.error('Get AI question types error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
};

// Get weak subject detection
const getWeakSubjects = async (req, res) => {
  try {
    const { studentId } = req.query;
    const targetStudentId = studentId || req.user._id;

    // Get quiz attempts
    const attempts = await QuizAttempt.find({
      studentId: targetStudentId,
      collegeId: req.user.collegeId,
      status: 'completed',
    }).populate('quizId', 'subjectId');

    // Calculate performance by subject
    const subjectPerformance = {};
    attempts.forEach(attempt => {
      if (attempt.quizId && attempt.quizId.subjectId) {
        const subjectId = attempt.quizId.subjectId.toString();
        if (!subjectPerformance[subjectId]) {
          subjectPerformance[subjectId] = {
            attempts: 0,
            totalMarks: 0,
            obtainedMarks: 0,
          };
        }
        subjectPerformance[subjectId].attempts++;
        subjectPerformance[subjectId].totalMarks += attempt.totalMarks;
        subjectPerformance[subjectId].obtainedMarks += attempt.marksObtained;
      }
    });

    // Calculate percentages
    const weakSubjects = Object.entries(subjectPerformance)
      .map(([subjectId, perf]) => ({
        subjectId,
        percentage: (perf.obtainedMarks / perf.totalMarks) * 100,
        attempts: perf.attempts,
      }))
      .filter(s => s.percentage < 50)
      .sort((a, b) => a.percentage - b.percentage);

    res.json({
      success: true,
      data: {
        weakSubjects,
        allSubjects: Object.entries(subjectPerformance).map(([subjectId, perf]) => ({
          subjectId,
          percentage: (perf.obtainedMarks / perf.totalMarks) * 100,
          attempts: perf.attempts,
        })),
      },
    });
  } catch (error) {
    console.error('Get weak subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
};

// Get quiz marks analytics
const getQuizMarks = async (req, res) => {
  try {
    const { quizId, subjectId } = req.query;
    const query = {
      collegeId: req.user.collegeId,
      status: 'completed',
    };

    if (quizId) query.quizId = quizId;

    const attempts = await QuizAttempt.find(query)
      .populate('quizId', 'subjectId title')
      .populate('studentId', 'name email');

    let filteredAttempts = attempts;
    if (subjectId) {
      filteredAttempts = attempts.filter(a => 
        a.quizId && a.quizId.subjectId?.toString() === subjectId
      );
    }

    const stats = {
      totalAttempts: filteredAttempts.length,
      averageMarks: 0,
      averagePercentage: 0,
      highestMarks: 0,
      lowestMarks: Infinity,
      attempts: filteredAttempts.map(a => ({
        studentId: a.studentId?._id,
        studentName: a.studentId?.name,
        quizTitle: a.quizId?.title,
        marksObtained: a.marksObtained,
        totalMarks: a.totalMarks,
        percentage: a.percentage,
        cheatingScore: a.cheatingScore,
      })),
    };

    if (filteredAttempts.length > 0) {
      stats.averageMarks = filteredAttempts.reduce((sum, a) => sum + a.marksObtained, 0) / filteredAttempts.length;
      stats.averagePercentage = filteredAttempts.reduce((sum, a) => sum + a.percentage, 0) / filteredAttempts.length;
      stats.highestMarks = Math.max(...filteredAttempts.map(a => a.marksObtained));
      stats.lowestMarks = Math.min(...filteredAttempts.map(a => a.marksObtained));
    }

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Get quiz marks error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
};

// Get time spent analytics
const getTimeSpent = async (req, res) => {
  try {
    const { studentId, startDate, endDate } = req.query;
    const query = {
      userId: studentId || req.user._id,
      collegeId: req.user.collegeId,
      type: { $in: ['content_view', 'quiz_attempt', 'chat_message', 'coding_session'] },
    };

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const analytics = await Analytics.find(query);

    const timeByType = {};
    analytics.forEach(a => {
      const duration = a.metadata?.duration || 0;
      if (!timeByType[a.type]) {
        timeByType[a.type] = 0;
      }
      timeByType[a.type] += duration;
    });

    res.json({
      success: true,
      data: {
        totalTime: Object.values(timeByType).reduce((sum, t) => sum + t, 0),
        timeByType,
      },
    });
  } catch (error) {
    console.error('Get time spent error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
};

// Get study streak
const getStudyStreak = async (req, res) => {
  try {
    const { studentId } = req.query;
    const targetStudentId = studentId || req.user._id;

    const user = await User.findById(targetStudentId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Get recent activity
    const recentActivity = await Analytics.find({
      userId: targetStudentId,
      collegeId: req.user.collegeId,
      timestamp: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }, // Last 30 days
    }).sort({ timestamp: -1 });

    // Calculate streak
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 30; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      checkDate.setHours(23, 59, 59, 999);

      const hasActivity = recentActivity.some(a => {
        const activityDate = new Date(a.timestamp);
        activityDate.setHours(0, 0, 0, 0);
        return activityDate.getTime() === checkDate.getTime();
      });

      if (hasActivity) {
        streak++;
      } else if (i > 0) {
        break; // Streak broken
      }
    }

    res.json({
      success: true,
      data: {
        streak,
        lastStudyDate: user.usageStats.lastStudyDate,
        totalLogins: user.usageStats.totalLogins,
      },
    });
  } catch (error) {
    console.error('Get study streak error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
};

// Get difficulty score heatmap
const getDifficultyHeatmap = async (req, res) => {
  try {
    const { subjectId } = req.query;
    const query = {
      collegeId: req.user.collegeId,
      type: 'quiz_attempt',
      status: 'completed',
    };

    const attempts = await QuizAttempt.find(query)
      .populate('quizId', 'subjectId questions');

    let filteredAttempts = attempts;
    if (subjectId) {
      filteredAttempts = attempts.filter(a => 
        a.quizId && a.quizId.subjectId?.toString() === subjectId
      );
    }

    // Group by difficulty
    const difficultyData = {
      easy: { total: 0, correct: 0 },
      medium: { total: 0, correct: 0 },
      hard: { total: 0, correct: 0 },
    };

    filteredAttempts.forEach(attempt => {
      if (attempt.quizId && attempt.quizId.questions) {
        attempt.quizId.questions.forEach((question, index) => {
          const answer = attempt.answers[index];
          if (answer) {
            const difficulty = question.difficulty || 'medium';
            difficultyData[difficulty].total++;
            if (answer.isCorrect) {
              difficultyData[difficulty].correct++;
            }
          }
        });
      }
    });

    const heatmap = Object.entries(difficultyData).map(([difficulty, data]) => ({
      difficulty,
      total: data.total,
      correct: data.correct,
      percentage: data.total > 0 ? (data.correct / data.total) * 100 : 0,
    }));

    res.json({
      success: true,
      data: heatmap,
    });
  } catch (error) {
    console.error('Get difficulty heatmap error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
};

module.exports = {
  getStudentUsage,
  getAIQuestionTypes,
  getWeakSubjects,
  getQuizMarks,
  getTimeSpent,
  getStudyStreak,
  getDifficultyHeatmap,
};

