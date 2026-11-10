const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const {
  validExamId,
  createExam,
  getExams,
  getExam,
  updateExam,
  deleteExam,
  publishExam,
  submitExam,
} = require('../controllers/examController');
const { getExamSubmissions } = require('../controllers/resultController');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize('teacher'), createExam);
router.get('/', authorize('teacher', 'student'), getExams);
router.get('/:id', authorize('teacher', 'student'), validExamId, getExam);
router.put('/:id', authorize('teacher'), validExamId, updateExam);
router.delete('/:id', authorize('teacher'), validExamId, deleteExam);
router.patch('/:id/publish', authorize('teacher'), validExamId, publishExam);
router.post('/:id/submit', authorize('student'), validExamId, submitExam);
router.get('/:id/submissions', authorize('teacher'), validExamId, getExamSubmissions);

module.exports = router;
