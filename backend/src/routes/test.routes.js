const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

/* ============================================================
   📌 Utility: Measure API Latency
============================================================== */
const getLatency = (reqTime) => `${Date.now() - reqTime}ms`;

/* ============================================================
   📌 AUTH TEST
============================================================== */
router.get('/auth/test', (req, res) => {
  const reqTime = Date.now();

  res.json({
    success: true,
    route: 'auth/test',
    message: 'Auth route is working',
    latency: getLatency(reqTime),
    timestamp: new Date().toISOString(),
  });
});

/* ============================================================
   📌 TEACHER TEST
============================================================== */
router.get('/teacher/test', (req, res) => {
  const reqTime = Date.now();

  res.json({
    success: true,
    route: 'teacher/test',
    message: 'Teacher route is working',
    latency: getLatency(reqTime),
    timestamp: new Date().toISOString(),
  });
});

/* ============================================================
   📌 STUDENT TEST
============================================================== */
router.get('/student/test', (req, res) => {
  const reqTime = Date.now();

  res.json({
    success: true,
    route: 'student/test',
    message: 'Student route is working',
    latency: getLatency(reqTime),
    timestamp: new Date().toISOString(),
  });
});

/* ============================================================
   📌 HEALTH CHECK (API + DB)
============================================================== */
router.get('/health-check', async (req, res) => {
  const reqTime = Date.now();

  // DB status
  let dbStatus = 'unknown';
  try {
    dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  } catch {
    dbStatus = 'error';
  }

  res.json({
    success: true,
    message: 'System health status',
    latency: getLatency(reqTime),
    server: {
      status: 'running',
      uptime: `${Math.floor(process.uptime())}s`,
      timestamp: new Date().toISOString(),
    },
    services: {
      api: 'running',
      database: dbStatus,
    },
  });
});

module.exports = router;
