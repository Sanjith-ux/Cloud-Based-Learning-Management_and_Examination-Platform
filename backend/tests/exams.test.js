const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';

const app = require('../src/server');
const pool = require('../src/config/database');
const initDb = require('../src/scripts/initDb');
const { gradeAnswer } = require('../src/controllers/examController');

const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const password = 'ExamTest123';
const accounts = {
  teacher: { name: 'Exam Teacher', email: `exam-teacher-${suffix}@example.com`, role: 'teacher' },
  otherTeacher: { name: 'Other Exam Teacher', email: `exam-other-teacher-${suffix}@example.com`, role: 'teacher' },
  student: { name: 'Exam Student', email: `exam-student-${suffix}@example.com`, role: 'student' },
  outsider: { name: 'Not Enrolled', email: `exam-outsider-${suffix}@example.com`, role: 'student' },
};
const tokens = {};
const courseIds = [];
const examIds = [];
let server;
let baseUrl;
let courseId;
let otherCourseId;

const HOUR = 60 * 60 * 1000;
const at = (offsetMs) => new Date(Date.now() + offsetMs).toISOString();

const QUESTIONS = [
  { text: 'What is 2 + 2?', type: 'mcq', options: ['3', '4', '5'], correct_answer: 1, marks: 10 },
  { text: 'The sky is blue.', type: 'true-false', correct_answer: 'True', marks: 5 },
  { text: 'Capital of France?', type: 'short', correct_answer: 'Paris', marks: 5 },
  { text: 'Explain recursion.', type: 'short', marks: 10 },
];

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json();
  return { status: response.status, data };
}

function examBody(overrides = {}) {
  return {
    title: 'Midterm Exam',
    description: 'Answer all questions.',
    course_id: courseId,
    duration: 60,
    passing_marks: 15,
    start_time: at(-HOUR),
    end_time: at(HOUR),
    questions: QUESTIONS,
    ...overrides,
  };
}

async function createExam(overrides, { publish = false } = {}) {
  const result = await api('/api/exams', { method: 'POST', token: tokens.teacher, body: examBody(overrides) });
  assert.equal(result.status, 201, JSON.stringify(result.data));
  const exam = result.data.data;
  examIds.push(exam.id);
  if (publish) {
    const published = await api(`/api/exams/${exam.id}/publish`, { method: 'PATCH', token: tokens.teacher });
    assert.equal(published.status, 200, JSON.stringify(published.data));
  }
  return exam;
}

function answersFor(exam, values) {
  return exam.questions.map((q, i) => ({ questionId: q.id, answer: values[i] }));
}

before(async () => {
  await initDb();
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  for (const [key, account] of Object.entries(accounts)) {
    const response = await api('/api/auth/register', { method: 'POST', body: { ...account, password } });
    assert.equal(response.status, 201);
    tokens[key] = response.data.token;
  }

  for (const token of [tokens.teacher, tokens.otherTeacher]) {
    const course = await api('/api/courses', {
      method: 'POST',
      token,
      body: { title: 'Exam Course', description: 'A course with exams.', published: true },
    });
    assert.equal(course.status, 201);
    courseIds.push(course.data.data.id);
  }
  [courseId, otherCourseId] = courseIds;

  const enrolled = await api(`/api/courses/${courseId}/enroll`, { method: 'POST', token: tokens.student });
  assert.equal(enrolled.status, 201);
});

after(async () => {
  if (examIds.length) {
    await pool.query('DELETE FROM submissions WHERE exam_id = ANY($1::int[])', [examIds]);
    await pool.query('DELETE FROM exams WHERE id = ANY($1::int[])', [examIds]);
  }
  if (courseIds.length) {
    await pool.query('DELETE FROM enrollments WHERE course_id = ANY($1::int[])', [courseIds]);
    await pool.query('DELETE FROM courses WHERE id = ANY($1::int[])', [courseIds]);
  }
  const emails = Object.values(accounts).map((account) => account.email);
  await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [emails]);
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('grading rules for each question type', () => {
  const mcq = { type: 'mcq', correct_answer: '1', marks: 10 };
  assert.equal(gradeAnswer(mcq, 1).marks_awarded, 10);
  assert.equal(gradeAnswer(mcq, '1').is_correct, true);
  assert.equal(gradeAnswer(mcq, 0).is_correct, false);
  assert.equal(gradeAnswer(mcq, undefined).is_correct, false);

  const tf = { type: 'true-false', correct_answer: 'False', marks: 5 };
  assert.equal(gradeAnswer(tf, 'false').is_correct, true);
  assert.equal(gradeAnswer(tf, 'True').is_correct, false);

  const short = { type: 'short', correct_answer: 'Binary  Search', marks: 5 };
  assert.equal(gradeAnswer(short, '  binary search ').is_correct, true);

  const manual = { type: 'short', correct_answer: '', marks: 10 };
  assert.deepEqual(gradeAnswer(manual, 'my essay'), { answer: 'my essay', is_correct: null, marks_awarded: 0, review: true });
  assert.equal(gradeAnswer(manual, '').review, false);
});

test('exam routes require authentication and the right role', async () => {
  assert.equal((await api('/api/exams')).status, 401);
  assert.equal((await api('/api/results/my')).status, 401);
  assert.equal((await api('/api/exams', { method: 'POST', token: tokens.student, body: examBody() })).status, 403);
  assert.equal((await api('/api/results/my', { token: tokens.teacher })).status, 403);
});

test('exam creation validates input and course ownership', async () => {
  const cases = [
    [{ title: '' }, 'title is required'],
    [{ duration: 0 }, 'duration must be 1 to 600 minutes'],
    [{ start_time: 'not a date' }, 'start_time must be a valid date and time'],
    [{ end_time: at(-2 * HOUR) }, 'end_time must be after start_time'],
    [{ grade: 'A' }, 'Unsupported exam field: grade'],
    [{ questions: [{ ...QUESTIONS[0], correct_answer: 5 }] }, 'questions[0].correct_answer must be an option index from 0 to 2'],
    [{ questions: [{ ...QUESTIONS[0], options: ['only one'] }] }, 'questions[0].options must have 2 to 10 options'],
    [{ questions: [{ ...QUESTIONS[1], correct_answer: 'Maybe' }] }, 'questions[0].correct_answer must be True or False'],
    [{ questions: [{ ...QUESTIONS[1], marks: 0 }] }, 'questions[0].marks must be a whole number from 1 to 1000'],
    [{ passing_marks: 31 }, 'passing_marks cannot be more than the total marks (30)'],
  ];
  for (const [overrides, message] of cases) {
    const result = await api('/api/exams', { method: 'POST', token: tokens.teacher, body: examBody(overrides) });
    assert.equal(result.status, 400, message);
    assert.equal(result.data.message, message);
  }

  const notMine = await api('/api/exams', {
    method: 'POST',
    token: tokens.teacher,
    body: examBody({ course_id: otherCourseId }),
  });
  assert.equal(notMine.status, 404);
});

test('teacher creates an exam and sees correct answers', async () => {
  const exam = await createExam();
  assert.equal(exam.total_marks, 30);
  assert.equal(exam.question_count, 4);
  assert.equal(exam.published, false);
  assert.equal(exam.status, 'open');
  assert.equal(exam.course_title, 'Exam Course');
  assert.deepEqual(exam.questions.map((q) => q.correct_answer), ['1', 'True', 'Paris', '']);
  assert.deepEqual(exam.questions[0].options, ['3', '4', '5']);

  const list = await api('/api/exams', { token: tokens.teacher });
  assert.ok(list.data.data.some((e) => e.id === exam.id));

  const other = await api(`/api/exams/${exam.id}`, { token: tokens.otherTeacher });
  assert.equal(other.status, 404);
  assert.equal((await api('/api/exams/abc', { token: tokens.teacher })).status, 400);
});

test('only published exams in enrolled courses are visible to students', async () => {
  const exam = await createExam();

  assert.equal((await api(`/api/exams/${exam.id}`, { token: tokens.student })).status, 404);
  let list = await api('/api/exams', { token: tokens.student });
  assert.ok(!list.data.data.some((e) => e.id === exam.id));

  const byOther = await api(`/api/exams/${exam.id}/publish`, { method: 'PATCH', token: tokens.otherTeacher });
  assert.equal(byOther.status, 404);
  const published = await api(`/api/exams/${exam.id}/publish`, { method: 'PATCH', token: tokens.teacher });
  assert.equal(published.status, 200);
  assert.equal(published.data.data.published, true);

  const view = await api(`/api/exams/${exam.id}`, { token: tokens.student });
  assert.equal(view.status, 200);
  assert.equal(view.data.data.questions.length, 4);
  for (const q of view.data.data.questions) assert.equal(q.correct_answer, undefined);

  list = await api('/api/exams', { token: tokens.student });
  assert.ok(list.data.data.some((e) => e.id === exam.id && e.submission_id === null));

  assert.equal((await api(`/api/exams/${exam.id}`, { token: tokens.outsider })).status, 404);
});

test('an exam without questions cannot be published', async () => {
  const exam = await createExam({ questions: [], passing_marks: 0 });
  const result = await api(`/api/exams/${exam.id}/publish`, { method: 'PATCH', token: tokens.teacher });
  assert.equal(result.status, 400);
  assert.equal(result.data.message, 'Add at least one question before publishing');
});

test('upcoming exams hide questions and reject submissions', async () => {
  const exam = await createExam({ start_time: at(HOUR), end_time: at(2 * HOUR) }, { publish: true });

  const view = await api(`/api/exams/${exam.id}`, { token: tokens.student });
  assert.equal(view.data.data.status, 'upcoming');
  assert.deepEqual(view.data.data.questions, []);

  const submit = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.student,
    body: { answers: [], timeTaken: 0 },
  });
  assert.equal(submit.status, 403);
  assert.equal(submit.data.message, 'Exam has not started yet');
});

test('closed exams reject submissions', async () => {
  const exam = await createExam({ start_time: at(-3 * HOUR), end_time: at(-2 * HOUR) }, { publish: true });
  const submit = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.student,
    body: { answers: [], timeTaken: 0 },
  });
  assert.equal(submit.status, 403);
  assert.equal(submit.data.message, 'Exam has ended');
});

test('students submit once, are graded automatically and can view results', async () => {
  const exam = await createExam({}, { publish: true });
  const other = await createExam({}, { publish: true });

  // Validation
  const foreign = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.student,
    body: { answers: [{ questionId: other.questions[0].id, answer: 1 }], timeTaken: 10 },
  });
  assert.equal(foreign.status, 400);
  const badTime = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.student,
    body: { answers: [], timeTaken: -1 },
  });
  assert.equal(badTime.status, 400);
  const outsider = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.outsider,
    body: { answers: [], timeTaken: 0 },
  });
  assert.equal(outsider.status, 404);
  const teacher = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.teacher,
    body: { answers: [], timeTaken: 0 },
  });
  assert.equal(teacher.status, 403);

  // MCQ right, true/false right (any case), short right (spaces/case), essay needs review
  const submit = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.student,
    body: {
      answers: answersFor(exam, [1, 'true', '  paris ', 'A function that calls itself.']),
      timeTaken: 1200,
      violations: ['tab-switch'],
    },
  });
  assert.equal(submit.status, 201, JSON.stringify(submit.data));
  const result = submit.data.data;
  assert.equal(result.score, 20);
  assert.equal(result.total_marks, 30);
  assert.equal(result.percentage, 66.67);
  assert.equal(result.passed, true);
  assert.equal(result.needs_review, true);
  assert.equal(result.time_taken, 1200);
  assert.deepEqual(result.violations, ['tab-switch']);

  const again = await api(`/api/exams/${exam.id}/submit`, {
    method: 'POST',
    token: tokens.student,
    body: { answers: [], timeTaken: 0 },
  });
  assert.equal(again.status, 409);

  // After submitting, the exam no longer sends questions
  const view = await api(`/api/exams/${exam.id}`, { token: tokens.student });
  assert.equal(view.data.data.submission_id, result.id);
  assert.deepEqual(view.data.data.questions, []);

  // Results lists
  for (const path of ['/api/results/my', '/api/submissions/my']) {
    const mine = await api(path, { token: tokens.student });
    assert.equal(mine.status, 200);
    const row = mine.data.data.find((s) => s.id === result.id);
    assert.equal(row.exam_title, 'Midterm Exam');
    assert.equal(row.course_title, 'Exam Course');
  }

  // While the exam is open the student sees their answers but not which are right
  const detail = await api(`/api/results/${result.id}`, { token: tokens.student });
  assert.equal(detail.status, 200);
  assert.equal(detail.data.data.answers_revealed, false);
  assert.equal(detail.data.data.answers.length, 4);
  assert.equal(detail.data.data.answers[0].answer, '1');
  assert.equal(detail.data.data.answers[0].correct_answer, undefined);
  assert.equal(detail.data.data.answers[0].is_correct, undefined);

  // The teacher sees everything
  const teacherView = await api(`/api/results/${result.id}`, { token: tokens.teacher });
  assert.equal(teacherView.data.data.answers_revealed, true);
  assert.deepEqual(teacherView.data.data.answers.map((a) => a.is_correct), [true, true, true, null]);

  // Nobody else can see it
  assert.equal((await api(`/api/results/${result.id}`, { token: tokens.outsider })).status, 404);
  assert.equal((await api(`/api/results/${result.id}`, { token: tokens.otherTeacher })).status, 404);

  // Teacher views of submissions
  const submissions = await api(`/api/exams/${exam.id}/submissions`, { token: tokens.teacher });
  assert.equal(submissions.status, 200);
  assert.equal(submissions.data.data.length, 1);
  assert.equal(submissions.data.data[0].student_name, 'Exam Student');
  assert.equal((await api(`/api/exams/${exam.id}/submissions`, { token: tokens.otherTeacher })).status, 404);

  const courseResults = await api(`/api/results/course/${courseId}`, { token: tokens.teacher });
  assert.equal(courseResults.status, 200);
  assert.ok(courseResults.data.data.some((s) => s.id === result.id));
  assert.equal((await api(`/api/results/course/${courseId}`, { token: tokens.otherTeacher })).status, 404);

  // Performance: one month with this student's score
  const performance = await api('/api/results/performance', { token: tokens.student });
  assert.equal(performance.status, 200);
  assert.equal(performance.data.data.length, 1);
  assert.match(performance.data.data[0].month, /^\d{4}-\d{2}$/);
  assert.equal(performance.data.data[0].score, 66.67);
  assert.equal(performance.data.data[0].average, 66.67);

  // Once submitted, scoring fields and questions are locked, and the exam cannot be deleted
  const changeQuestions = await api(`/api/exams/${exam.id}`, {
    method: 'PUT',
    token: tokens.teacher,
    body: { questions: QUESTIONS.slice(0, 1) },
  });
  assert.equal(changeQuestions.status, 409);
  assert.equal(changeQuestions.data.message, 'questions cannot be changed after students have submitted');
  assert.equal((await api(`/api/exams/${exam.id}`, { method: 'DELETE', token: tokens.teacher })).status, 409);

  // Closing the exam reveals the correct answers to the student
  const closed = await api(`/api/exams/${exam.id}`, {
    method: 'PUT',
    token: tokens.teacher,
    body: { title: 'Midterm Exam (closed)', end_time: at(-60 * 1000) },
  });
  assert.equal(closed.status, 200, JSON.stringify(closed.data));
  assert.equal(closed.data.data.status, 'closed');

  const revealed = await api(`/api/results/${result.id}`, { token: tokens.student });
  assert.equal(revealed.data.data.answers_revealed, true);
  assert.equal(revealed.data.data.answers[0].correct_answer, '1');
});

test('teacher updates and deletes an exam without submissions', async () => {
  const exam = await createExam();

  const updated = await api(`/api/exams/${exam.id}`, {
    method: 'PUT',
    token: tokens.teacher,
    body: { title: 'Renamed Exam', passing_marks: 5, questions: QUESTIONS.slice(0, 2) },
  });
  assert.equal(updated.status, 200, JSON.stringify(updated.data));
  assert.equal(updated.data.data.title, 'Renamed Exam');
  assert.equal(updated.data.data.total_marks, 15);
  assert.equal(updated.data.data.questions.length, 2);

  const badUpdate = await api(`/api/exams/${exam.id}`, {
    method: 'PUT',
    token: tokens.teacher,
    body: { course_id: otherCourseId },
  });
  assert.equal(badUpdate.status, 400);
  assert.equal((await api(`/api/exams/${exam.id}`, { method: 'PUT', token: tokens.otherTeacher, body: { title: 'Hacked' } })).status, 404);

  assert.equal((await api(`/api/exams/${exam.id}`, { method: 'DELETE', token: tokens.otherTeacher })).status, 404);
  assert.equal((await api(`/api/exams/${exam.id}`, { method: 'DELETE', token: tokens.teacher })).status, 204);
  assert.equal((await api(`/api/exams/${exam.id}`, { token: tokens.teacher })).status, 404);

  const questions = await pool.query('SELECT COUNT(*)::int AS n FROM questions WHERE exam_id = $1', [exam.id]);
  assert.equal(questions.rows[0].n, 0);
});
