const express = require('express');
require('dotenv').config();
const pool = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const studentRoutes = require('./routes/studentRoutes');
const examRoutes = require('./routes/examRoutes');
const resultRoutes = require('./routes/resultRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const { metricsMiddleware, metricsHandler } = require('./config/metrics');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(metricsMiddleware);
app.use(express.json());

// Prometheus scrapes this endpoint
app.get('/metrics', metricsHandler);

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/submissions', submissionRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Backend API is running',
  });
});

app.get('/api/db-test', async (req, res) => {
  try {
    await pool.query('SELECT NOW()');

    res.json({
      success: true,
      message: 'Database connected successfully',
    });
  } catch (error) {
    console.error('Database connection test failed:', error.message);

    res.status(500).json({
      success: false,
      message: 'Database connection failed',
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

if (require.main === module) {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not set. Check your .env file.');
    process.exit(1);
  }
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;
