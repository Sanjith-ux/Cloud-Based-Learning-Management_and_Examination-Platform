const pool = require('../config/database');
const { examSubmissionsTotal, examViolationsTotal } = require('../config/metrics');

const EXAM_FIELDS = [
  'title',
  'description',
  'course_id',
  'duration',
  'passing_marks',
  'start_time',
  'end_time',
  'questions',
];
// Changing these after students submit would make stored scores wrong
const LOCKED_AFTER_SUBMISSION = ['duration', 'passing_marks', 'questions'];
const QUESTION_FIELDS = ['text', 'type', 'options', 'correct_answer', 'marks'];
const QUESTION_TYPES = ['mcq', 'true-false', 'short'];
const MAX_QUESTIONS = 200;
// Lets an auto-submit that fires exactly at time-up still be accepted
const SUBMIT_GRACE = "INTERVAL '2 minutes'";

const EXAM_SELECT = `
  SELECT e.id, e.course_id, c.title AS course_title, e.teacher_id, e.title, e.description,
         e.duration, e.passing_marks,
         COALESCE(q.total_marks, 0)::int AS total_marks,
         COALESCE(q.question_count, 0)::int AS question_count,
         (SELECT COUNT(*) FROM submissions s WHERE s.exam_id = e.id)::int AS submission_count,
         e.start_time, e.end_time, e.published,
         CASE WHEN NOW() < e.start_time THEN 'upcoming'
              WHEN NOW() > e.end_time THEN 'closed'
              ELSE 'open' END AS status,
         e.created_at, e.updated_at
  FROM exams e
  JOIN courses c ON c.id = e.course_id
  LEFT JOIN (
    SELECT exam_id, SUM(marks) AS total_marks, COUNT(*) AS question_count
    FROM questions GROUP BY exam_id
  ) q ON q.exam_id = e.id`;

// Students may only see published exams in courses they are enrolled in
const STUDENT_CAN_SEE = `e.published = TRUE AND EXISTS (
  SELECT 1 FROM enrollments en WHERE en.course_id = e.course_id AND en.student_id = $1)`;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function validIdParam(param, key, label) {
  return (req, res, next) => {
    const id = Number(req.params[param]);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, message: `Invalid ${label} ID` });
    }
    req[key] = id;
    next();
  };
}

const validExamId = validIdParam('id', 'examId', 'exam');

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isInt(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function parseDate(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseQuestion(q, index) {
  const at = `questions[${index}]`;
  if (!isObject(q)) return { error: `${at} must be an object` };

  const unknown = Object.keys(q).filter((field) => !QUESTION_FIELDS.includes(field));
  if (unknown.length) return { error: `Unsupported question field: ${unknown[0]}` };

  if (typeof q.text !== 'string' || !q.text.trim()) return { error: `${at}.text is required` };
  if (!QUESTION_TYPES.includes(q.type)) {
    return { error: `${at}.type must be one of ${QUESTION_TYPES.join(', ')}` };
  }
  if (!isInt(q.marks, 1, 1000)) return { error: `${at}.marks must be a whole number from 1 to 1000` };

  const question = { text: q.text.trim(), type: q.type, marks: q.marks, options: null };

  if (q.type === 'mcq') {
    const options = q.options;
    if (!Array.isArray(options) || options.length < 2 || options.length > 10) {
      return { error: `${at}.options must have 2 to 10 options` };
    }
    if (options.some((o) => typeof o !== 'string' || !o.trim())) {
      return { error: `${at}.options must be non-empty strings` };
    }
    const correct = Number(q.correct_answer);
    if (q.correct_answer === '' || !isInt(correct, 0, options.length - 1)) {
      return { error: `${at}.correct_answer must be an option index from 0 to ${options.length - 1}` };
    }
    question.options = options.map((o) => o.trim());
    question.correct_answer = String(correct);
    return { question };
  }

  if (q.options !== undefined && q.options !== null) {
    return { error: `${at}.options is only allowed for mcq questions` };
  }

  if (q.type === 'true-false') {
    const value = String(q.correct_answer).trim().toLowerCase();
    if (value !== 'true' && value !== 'false') {
      return { error: `${at}.correct_answer must be True or False` };
    }
    question.correct_answer = value === 'true' ? 'True' : 'False';
    return { question };
  }

  // Short answer: an expected answer is optional. Without one it is marked for manual review.
  if (q.correct_answer !== undefined && q.correct_answer !== null && typeof q.correct_answer !== 'string') {
    return { error: `${at}.correct_answer must be text` };
  }
  question.correct_answer = (q.correct_answer || '').trim();
  return { question };
}

function parseExamInput(body, { partial = false } = {}) {
  if (!isObject(body)) return { error: 'Request body must be an object' };

  const unknown = Object.keys(body).filter((field) => !EXAM_FIELDS.includes(field));
  if (unknown.length) return { error: `Unsupported exam field: ${unknown[0]}` };

  const values = {};
  const required = (field) => !partial && body[field] === undefined;

  if (body.title !== undefined || required('title')) {
    if (typeof body.title !== 'string' || !body.title.trim()) return { error: 'title is required' };
    if (body.title.trim().length > 200) return { error: 'title must be 200 characters or fewer' };
    values.title = body.title.trim();
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') return { error: 'description must be text' };
    values.description = body.description.trim();
  } else if (!partial) {
    values.description = '';
  }

  if (partial && body.course_id !== undefined) return { error: 'course_id cannot be changed' };
  if (!partial) {
    if (!isInt(body.course_id, 1, Number.MAX_SAFE_INTEGER)) return { error: 'course_id is required' };
    values.course_id = body.course_id;
  }

  if (body.duration !== undefined || required('duration')) {
    if (!isInt(body.duration, 1, 600)) return { error: 'duration must be 1 to 600 minutes' };
    values.duration = body.duration;
  }

  if (body.passing_marks !== undefined || required('passing_marks')) {
    if (!isInt(body.passing_marks, 0, 100000)) return { error: 'passing_marks must be a whole number of 0 or more' };
    values.passing_marks = body.passing_marks;
  }

  for (const field of ['start_time', 'end_time']) {
    if (body[field] !== undefined || required(field)) {
      const date = parseDate(body[field]);
      if (!date) return { error: `${field} must be a valid date and time` };
      values[field] = date;
    }
  }

  if (body.questions !== undefined) {
    if (!Array.isArray(body.questions) || body.questions.length > MAX_QUESTIONS) {
      return { error: `questions must be a list of up to ${MAX_QUESTIONS} questions` };
    }
    values.questions = [];
    for (const [index, q] of body.questions.entries()) {
      const { question, error } = parseQuestion(q, index);
      if (error) return { error };
      values.questions.push(question);
    }
  }

  if (partial && Object.keys(values).length === 0) return { error: 'At least one exam field is required' };
  return { values };
}

function sendError(res, error, operation) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ success: false, message: error.message });
  }
  console.error(`${operation} error:`, error.message);
  return res.status(500).json({ success: false, message: 'Something went wrong' });
}

async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function insertQuestions(client, examId, questions) {
  for (const [position, q] of questions.entries()) {
    await client.query(
      `INSERT INTO questions (exam_id, position, text, type, options, correct_answer, marks)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [examId, position + 1, q.text, q.type, q.options && JSON.stringify(q.options), q.correct_answer, q.marks]
    );
  }
}

async function loadQuestions(db, examId, { withAnswers }) {
  const result = await db.query(
    `SELECT id, position, text, type, options, marks${withAnswers ? ', correct_answer' : ''}
     FROM questions WHERE exam_id = $1 ORDER BY position, id`,
    [examId]
  );
  return result.rows;
}

async function loadExam(db, examId) {
  const result = await db.query(`${EXAM_SELECT} WHERE e.id = $1`, [examId]);
  return result.rows[0];
}

function checkPassingMarks(exam) {
  if (exam.question_count > 0 && exam.passing_marks > exam.total_marks) {
    throw new HttpError(400, `passing_marks cannot be more than the total marks (${exam.total_marks})`);
  }
}

async function createExam(req, res) {
  const { values, error } = parseExamInput(req.body);
  if (error) return res.status(400).json({ success: false, message: error });
  if (values.end_time <= values.start_time) {
    return res.status(400).json({ success: false, message: 'end_time must be after start_time' });
  }

  try {
    const exam = await withTransaction(async (client) => {
      const course = await client.query(
        'SELECT id FROM courses WHERE id = $1 AND teacher_id = $2',
        [values.course_id, req.user.id]
      );
      if (!course.rows.length) throw new HttpError(404, 'Course not found');

      const inserted = await client.query(
        `INSERT INTO exams (course_id, teacher_id, title, description, duration, passing_marks, start_time, end_time)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [values.course_id, req.user.id, values.title, values.description, values.duration,
          values.passing_marks, values.start_time, values.end_time]
      );
      const examId = inserted.rows[0].id;
      await insertQuestions(client, examId, values.questions || []);

      const created = await loadExam(client, examId);
      checkPassingMarks(created);
      created.questions = await loadQuestions(client, examId, { withAnswers: true });
      return created;
    });
    return res.status(201).json({ success: true, data: exam });
  } catch (error) {
    return sendError(res, error, 'Create exam');
  }
}

async function getExams(req, res) {
  try {
    if (req.user.role === 'teacher') {
      const params = [req.user.id];
      let filter = '';
      if (req.query.courseId !== undefined) {
        const courseId = Number(req.query.courseId);
        if (!Number.isSafeInteger(courseId) || courseId < 1) {
          return res.status(400).json({ success: false, message: 'Invalid course ID' });
        }
        params.push(courseId);
        filter = ' AND e.course_id = $2';
      }
      const result = await pool.query(
        `${EXAM_SELECT} WHERE e.teacher_id = $1${filter} ORDER BY e.start_time DESC, e.id DESC`,
        params
      );
      return res.json({ success: true, data: result.rows });
    }

    const result = await pool.query(
      `SELECT x.*, s.id AS submission_id
       FROM (${EXAM_SELECT} WHERE ${STUDENT_CAN_SEE}) x
       LEFT JOIN submissions s ON s.exam_id = x.id AND s.student_id = $1
       ORDER BY x.start_time DESC, x.id DESC`,
      [req.user.id]
    );
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    return sendError(res, error, 'Get exams');
  }
}

async function getExam(req, res) {
  try {
    if (req.user.role === 'teacher') {
      const exam = await loadExam(pool, req.examId);
      if (!exam || exam.teacher_id !== req.user.id) {
        return res.status(404).json({ success: false, message: 'Exam not found' });
      }
      exam.questions = await loadQuestions(pool, req.examId, { withAnswers: true });
      return res.json({ success: true, data: exam });
    }

    const result = await pool.query(
      `SELECT x.*, s.id AS submission_id
       FROM (${EXAM_SELECT} WHERE e.id = $2 AND ${STUDENT_CAN_SEE}) x
       LEFT JOIN submissions s ON s.exam_id = x.id AND s.student_id = $1`,
      [req.user.id, req.examId]
    );
    const exam = result.rows[0];
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    // Questions (never the answers) are only sent while the exam is open and not yet submitted
    exam.questions = exam.status === 'open' && !exam.submission_id
      ? await loadQuestions(pool, req.examId, { withAnswers: false })
      : [];
    return res.json({ success: true, data: exam });
  } catch (error) {
    return sendError(res, error, 'Get exam');
  }
}

async function updateExam(req, res) {
  const { values, error } = parseExamInput(req.body, { partial: true });
  if (error) return res.status(400).json({ success: false, message: error });

  try {
    const exam = await withTransaction(async (client) => {
      const current = await client.query(
        `SELECT e.start_time, e.end_time,
                EXISTS (SELECT 1 FROM submissions s WHERE s.exam_id = e.id) AS has_submissions
         FROM exams e WHERE e.id = $1 AND e.teacher_id = $2 FOR UPDATE`,
        [req.examId, req.user.id]
      );
      if (!current.rows.length) throw new HttpError(404, 'Exam not found');
      const { start_time, end_time, has_submissions } = current.rows[0];

      const locked = LOCKED_AFTER_SUBMISSION.filter((field) => values[field] !== undefined);
      if (has_submissions && locked.length) {
        throw new HttpError(409, `${locked[0]} cannot be changed after students have submitted`);
      }

      const start = values.start_time || start_time;
      const end = values.end_time || end_time;
      if (end <= start) throw new HttpError(400, 'end_time must be after start_time');

      const fields = Object.keys(values).filter((field) => field !== 'questions');
      const assignments = fields.map((field, index) => `${field} = $${index + 1}`);
      assignments.push('updated_at = NOW()');
      const params = fields.map((field) => values[field]);
      params.push(req.examId);
      await client.query(`UPDATE exams SET ${assignments.join(', ')} WHERE id = $${params.length}`, params);

      if (values.questions) {
        await client.query('DELETE FROM questions WHERE exam_id = $1', [req.examId]);
        await insertQuestions(client, req.examId, values.questions);
      }

      const updated = await loadExam(client, req.examId);
      checkPassingMarks(updated);
      if (updated.published && updated.question_count === 0) {
        throw new HttpError(400, 'A published exam must have at least one question');
      }
      updated.questions = await loadQuestions(client, req.examId, { withAnswers: true });
      return updated;
    });
    return res.json({ success: true, data: exam });
  } catch (error) {
    return sendError(res, error, 'Update exam');
  }
}

async function deleteExam(req, res) {
  try {
    const result = await pool.query(
      'DELETE FROM exams WHERE id = $1 AND teacher_id = $2 RETURNING id',
      [req.examId, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Exam not found' });
    return res.status(204).end();
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({
        success: false,
        message: 'Exam cannot be deleted after students have submitted',
      });
    }
    return sendError(res, error, 'Delete exam');
  }
}

// PATCH /exams/:id/publish  body (optional): { "published": false } to unpublish
async function publishExam(req, res) {
  const body = req.body || {};
  if (body.published !== undefined && typeof body.published !== 'boolean') {
    return res.status(400).json({ success: false, message: 'published must be a boolean' });
  }
  const published = body.published !== false;

  try {
    const exam = await loadExam(pool, req.examId);
    if (!exam || exam.teacher_id !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    if (published) {
      if (exam.question_count === 0) {
        return res.status(400).json({ success: false, message: 'Add at least one question before publishing' });
      }
      checkPassingMarks(exam);
    }

    await pool.query('UPDATE exams SET published = $1, updated_at = NOW() WHERE id = $2', [published, req.examId]);
    const updated = await loadExam(pool, req.examId);
    return res.json({ success: true, data: updated });
  } catch (error) {
    return sendError(res, error, 'Publish exam');
  }
}

function normalizeText(value) {
  return String(value).trim().replace(/\s+/g, ' ').toLowerCase();
}

// Returns { answer, is_correct, marks_awarded, review }
function gradeAnswer(question, raw) {
  const answered = raw !== undefined && raw !== null && String(raw).trim() !== '';
  const answer = answered ? String(raw).slice(0, 5000) : '';

  if (question.type === 'short' && !question.correct_answer) {
    // No expected answer: a teacher has to mark it
    return { answer, is_correct: answered ? null : false, marks_awarded: 0, review: answered };
  }
  if (!answered) return { answer, is_correct: false, marks_awarded: 0, review: false };

  let correct;
  if (question.type === 'mcq') {
    correct = String(Number(raw)) === question.correct_answer;
  } else {
    // true-false and short answers: compare ignoring case and extra spaces
    correct = normalizeText(raw) === normalizeText(question.correct_answer);
  }
  return { answer, is_correct: correct, marks_awarded: correct ? question.marks : 0, review: false };
}

function parseSubmission(body) {
  if (!isObject(body)) return { error: 'Request body must be an object' };

  const { answers = [], violations = [] } = body;
  const timeTaken = body.timeTaken ?? body.time_taken ?? 0;

  if (!Array.isArray(answers)) return { error: 'answers must be a list' };
  const byQuestion = new Map();
  for (const item of answers) {
    if (!isObject(item)) return { error: 'Each answer must be an object' };
    const questionId = Number(item.questionId ?? item.question_id);
    if (!Number.isSafeInteger(questionId) || questionId < 1) return { error: 'Each answer needs a valid questionId' };
    if (byQuestion.has(questionId)) return { error: `Question ${questionId} is answered more than once` };
    const value = item.answer;
    if (value !== undefined && value !== null && typeof value !== 'string' && typeof value !== 'number') {
      return { error: 'answer must be text or a number' };
    }
    byQuestion.set(questionId, value);
  }

  if (!isInt(timeTaken, 0, 86400)) return { error: 'timeTaken must be a whole number of seconds' };

  if (!Array.isArray(violations) || violations.length > 100 || violations.some((v) => typeof v !== 'string')) {
    return { error: 'violations must be a list of up to 100 strings' };
  }

  return {
    values: {
      answers: byQuestion,
      timeTaken,
      violations: violations.map((v) => v.slice(0, 200)),
    },
  };
}

async function submitExam(req, res) {
  const { values, error } = parseSubmission(req.body);
  if (error) return res.status(400).json({ success: false, message: error });

  try {
    const submission = await withTransaction(async (client) => {
      const examResult = await client.query(
        `SELECT e.id, e.passing_marks,
                NOW() < e.start_time AS not_started,
                NOW() > e.end_time + ${SUBMIT_GRACE} AS ended
         FROM exams e WHERE e.id = $2 AND ${STUDENT_CAN_SEE}`,
        [req.user.id, req.examId]
      );
      const exam = examResult.rows[0];
      if (!exam) throw new HttpError(404, 'Exam not found');
      if (exam.not_started) throw new HttpError(403, 'Exam has not started yet');
      if (exam.ended) throw new HttpError(403, 'Exam has ended');

      const questions = await loadQuestions(client, req.examId, { withAnswers: true });
      const questionIds = new Set(questions.map((q) => q.id));
      for (const questionId of values.answers.keys()) {
        if (!questionIds.has(questionId)) throw new HttpError(400, `Question ${questionId} is not part of this exam`);
      }

      // Every question gets a row, so unanswered ones show up in the result too
      const graded = questions.map((q) => ({ question_id: q.id, ...gradeAnswer(q, values.answers.get(q.id)) }));
      const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
      const score = graded.reduce((sum, a) => sum + a.marks_awarded, 0);
      const percentage = totalMarks ? Math.round((score / totalMarks) * 10000) / 100 : 0;
      const needsReview = graded.some((a) => a.review);

      const inserted = await client.query(
        `INSERT INTO submissions
           (exam_id, student_id, score, total_marks, percentage, passed, needs_review, time_taken, violations)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, exam_id, student_id, score, total_marks, percentage, passed, needs_review,
                   time_taken, violations, submitted_at`,
        [req.examId, req.user.id, score, totalMarks, percentage, score >= exam.passing_marks,
          needsReview, values.timeTaken, JSON.stringify(values.violations)]
      );
      const row = inserted.rows[0];

      for (const a of graded) {
        await client.query(
          `INSERT INTO submission_answers (submission_id, question_id, answer, is_correct, marks_awarded)
           VALUES ($1, $2, $3, $4, $5)`,
          [row.id, a.question_id, a.answer, a.is_correct, a.marks_awarded]
        );
      }
      return row;
    });

    examSubmissionsTotal.inc({ result: submission.passed ? 'passed' : 'failed' });
    if (submission.violations.length) examViolationsTotal.inc(submission.violations.length);

    return res.status(201).json({ success: true, data: submission });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'You have already submitted this exam' });
    }
    return sendError(res, error, 'Submit exam');
  }
}

module.exports = {
  HttpError,
  validIdParam,
  validExamId,
  createExam,
  getExams,
  getExam,
  updateExam,
  deleteExam,
  publishExam,
  submitExam,
  gradeAnswer,
};
