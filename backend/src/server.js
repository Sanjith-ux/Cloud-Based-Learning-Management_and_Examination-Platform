const express = require('express');
const pool = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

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

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
