const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { getMyCourses } = require('../controllers/courseController');

const router = express.Router();

router.use(authenticate);
router.get('/me/courses', authorize('student'), getMyCourses);

module.exports = router;
