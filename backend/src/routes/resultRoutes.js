const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  validResultId,
  validCourseIdParam,
  getMyResults,
  getResult,
  getPerformance,
  getCourseResults,
} = require('../controllers/resultController');

const router = express.Router();

router.use(authenticate);

router.get('/my', authorize('student'), getMyResults);
router.get('/performance', authorize('student'), getPerformance);
router.get('/course/:courseId', authorize('teacher'), validCourseIdParam, getCourseResults);
router.get('/:id', authorize('teacher', 'student'), validResultId, getResult);

module.exports = router;
