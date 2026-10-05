const express = require('express');
const { body } = require('express-validator');
const { register, login, me } = require('../controllers/authController');
const authenticate = require('../middleware/auth');

const router = express.Router();

// Public registration may only create students or teachers, never admins
router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail({ gmail_remove_dots: false }),
    body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters'),
    body('role').optional().isIn(['student', 'teacher']).withMessage('Role must be student or teacher'),
  ],
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail({ gmail_remove_dots: false }),
    body('password').isString().notEmpty().withMessage('Password is required'),
  ],
  login
);

router.get('/me', authenticate, me);

module.exports = router;
