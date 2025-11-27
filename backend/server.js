const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const corsMiddleware = require('./src/config/cors');
const errorHandler = require('./src/middlewares/error.middleware');
const logger = require('./src/config/logger');
require('dotenv').config();

const app = express();

const createDefaultAdmin = require("./src/config/createDefaultAdmin");
createDefaultAdmin();

// Middleware
app.use(helmet());
app.use(compression());
// Use morgan with winston stream
app.use(morgan(':method :url :status :res[content-length] - :response-time ms', { stream: { write: (message) => logger.http(message.trim()) } }));
app.use(corsMiddleware);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
// Handle sendBeacon blob requests
app.use((req, res, next) => {
  if (req.is('text/plain') || req.is('application/json')) {
    if (typeof req.body === 'string' && req.body) {
      try {
        req.body = JSON.parse(req.body);
      } catch (e) {
        // If not JSON, keep as string
      }
    }
  }
  next();
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Database connection
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/yds-eduai');
    logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);
    logger.info(`📊 Database: ${conn.connection.name}`);
  } catch (error) {
    logger.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

// Connect to database before starting server
connectDB();

// Test routes (before auth)
app.use('/api/test', require('./src/routes/test.routes'));

// Routes
app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/users', require('./src/routes/user.routes'));
app.use('/api/colleges', require('./src/routes/college.routes'));
app.use('/api/subjects', require('./src/routes/subject.routes'));
app.use('/api/content', require('./src/routes/content.routes'));
app.use('/api/quiz', require('./src/routes/quiz.routes'));
app.use('/api/ai', require('./src/routes/ai.routes'));
app.use('/api/analytics', require('./src/routes/analytics.routes'));
app.use('/api/coding', require('./src/routes/coding.routes'));
app.use('/api/public', require('./src/routes/public.routes'));
app.use('/api/teacher', require('./src/routes/teacher.routes'));
app.use('/api/student', require('./src/routes/student.routes'));
app.use('/api/manager', require('./src/routes/manager.routes'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware (ALWAYS last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
});

module.exports = app;

