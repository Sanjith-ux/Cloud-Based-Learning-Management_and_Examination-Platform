const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const pool = require('../config/database');
const { loginAttemptsTotal } = require('../config/metrics');

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

function safeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

function hasValidationErrors(req, res) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
  });
  return true;
}

async function register(req, res) {
  if (hasValidationErrors(req, res)) return;

  const { name, email, password, role = 'student' } = req.body;

  try {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash, role]
    );
    const user = result.rows[0];

    res.status(201).json({ success: true, token: signToken(user), user: safeUser(user) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }
    console.error('Register error:', error.message);
    res.status(500).json({ success: false, message: 'Something went wrong' });
  }
}

async function login(req, res) {
  if (hasValidationErrors(req, res)) return;

  const { email, password } = req.body;

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    // Same message for unknown email and wrong password
    const passwordOk = user && (await bcrypt.compare(password, user.password_hash));
    if (!passwordOk) {
      loginAttemptsTotal.inc({ result: 'failure' });
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    loginAttemptsTotal.inc({ result: 'success' });
    res.json({ success: true, token: signToken(user), user: safeUser(user) });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ success: false, message: 'Something went wrong' });
  }
}

async function me(req, res) {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    console.error('Me error:', error.message);
    res.status(500).json({ success: false, message: 'Something went wrong' });
  }
}

module.exports = { register, login, me };
