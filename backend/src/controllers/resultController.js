const pool = require('../config/database');
const { validIdParam } = require('./examController');

const SUBMISSION_SELECT = `
  SELECT s.id, s.exam_id, e.title AS exam_title, e.course_id, c.title AS course_title,
         s.student_id, u.name AS student_name, u.email AS student_email,
         s.score, s.total_marks, s.percentage, s.passed, s.needs_review,
         s.time_taken, s.violations, s.submitted_at
  FROM submissions s
  JOIN exams e ON e.id = s.exam_id
  JOIN courses c ON c.id = e.course_id
  JOIN users u ON u.id = s.student_id`;

const validResultId = validIdParam('id', 'resultId', 'result');
const validCourseIdParam = validIdParam('courseId', 'courseId', 'course');

function sendError(res, error, operation) {
  console.error(`${operation} error:`, error.message);
  return res.status(500).json({ success: false, message: 'Something went wrong' });
}

// GET /api/results/my and /api/submissions/my
async function getMyResults(req, res) {
  try {
    const result = await pool.query(
      `${SUBMISSION_SELECT} WHERE s.student_id = $1 ORDER BY s.submitted_at DESC, s.id DESC`,
      [req.user.id]
    );
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    return sendError(res, error, 'Get my results');
  }
}

// GET /api/results/:id: the student who submitted it, or the teacher who owns the exam
async function getResult(req, res) {
  try {
    const result = await pool.query(
      `SELECT x.*, e.teacher_id AS exam_teacher_id, NOW() > e.end_time AS exam_closed
       FROM (${SUBMISSION_SELECT} WHERE s.id = $1) x
       JOIN exams e ON e.id = x.exam_id
       WHERE x.student_id = $2 OR e.teacher_id = $2`,
      [req.resultId, req.user.id]
    );
    const submission = result.rows[0];
    if (!submission) return res.status(404).json({ success: false, message: 'Result not found' });

    const isTeacher = submission.exam_teacher_id === req.user.id;
    // Students only see which answers were right after the exam closes, so answers cannot be shared
    const reveal = isTeacher || submission.exam_closed;

    const answers = await pool.query(
      `SELECT a.question_id, q.position, q.text, q.type, q.options, q.marks, a.answer,
              a.is_correct, a.marks_awarded, q.correct_answer
       FROM submission_answers a
       JOIN questions q ON q.id = a.question_id
       WHERE a.submission_id = $1
       ORDER BY q.position, q.id`,
      [req.resultId]
    );
    submission.answers = answers.rows.map((a) => {
      if (reveal) return a;
      const { is_correct, marks_awarded, correct_answer, ...rest } = a;
      return rest;
    });
    submission.answers_revealed = reveal;
    delete submission.exam_teacher_id;
    return res.json({ success: true, data: submission });
  } catch (error) {
    return sendError(res, error, 'Get result');
  }
}

// GET /api/results/performance: the student's average per month compared with
// the average of everyone who took the same exams
async function getPerformance(req, res) {
  try {
    const result = await pool.query(
      `WITH mine AS (
         SELECT exam_id, percentage, date_trunc('month', submitted_at) AS month
         FROM submissions WHERE student_id = $1
       )
       SELECT to_char(m.month, 'YYYY-MM') AS month,
              ROUND(AVG(m.percentage)::numeric, 2)::float8 AS score,
              ROUND((
                SELECT AVG(s.percentage) FROM submissions s
                WHERE s.exam_id IN (SELECT exam_id FROM mine WHERE mine.month = m.month)
              )::numeric, 2)::float8 AS average
       FROM mine m
       GROUP BY m.month
       ORDER BY m.month`,
      [req.user.id]
    );
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    return sendError(res, error, 'Get performance');
  }
}

// GET /api/results/course/:courseId: all results for the teacher's course
async function getCourseResults(req, res) {
  try {
    const course = await pool.query(
      'SELECT id FROM courses WHERE id = $1 AND teacher_id = $2',
      [req.courseId, req.user.id]
    );
    if (!course.rows.length) return res.status(404).json({ success: false, message: 'Course not found' });

    const result = await pool.query(
      `${SUBMISSION_SELECT} WHERE e.course_id = $1 ORDER BY s.submitted_at DESC, s.id DESC`,
      [req.courseId]
    );
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    return sendError(res, error, 'Get course results');
  }
}

// GET /api/exams/:id/submissions: all submissions for the teacher's exam
async function getExamSubmissions(req, res) {
  try {
    const exam = await pool.query(
      'SELECT id FROM exams WHERE id = $1 AND teacher_id = $2',
      [req.examId, req.user.id]
    );
    if (!exam.rows.length) return res.status(404).json({ success: false, message: 'Exam not found' });

    const result = await pool.query(
      `${SUBMISSION_SELECT} WHERE s.exam_id = $1 ORDER BY s.percentage DESC, s.submitted_at`,
      [req.examId]
    );
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    return sendError(res, error, 'Get exam submissions');
  }
}

module.exports = {
  validResultId,
  validCourseIdParam,
  getMyResults,
  getResult,
  getPerformance,
  getCourseResults,
  getExamSubmissions,
};
