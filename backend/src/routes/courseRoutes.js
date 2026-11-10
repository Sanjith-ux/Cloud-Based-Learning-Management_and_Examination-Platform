const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  validCourseId,
  createCourse,
  getCourses,
  getCourse,
  updateCourse,
  deleteCourse,
  enroll,
} = require('../controllers/courseController');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize('teacher'), createCourse);
router.get('/', authorize('teacher', 'student'), getCourses);
router.get('/:id', authorize('teacher', 'student'), validCourseId, getCourse);
router.put('/:id', authorize('teacher'), validCourseId, updateCourse);
router.delete('/:id', authorize('teacher'), validCourseId, deleteCourse);
router.post('/:id/enroll', authorize('student'), validCourseId, enroll);

module.exports = router;
