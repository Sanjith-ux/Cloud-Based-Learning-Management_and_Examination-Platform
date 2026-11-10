const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/config/database');
const initDb = require('../src/scripts/initDb');

const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const teacherEmail = `course-teacher-${suffix}@example.com`;
const studentEmail = `course-student-${suffix}@example.com`;
let teacherId;
let studentId;
let courseId;

before(async () => {
  await initDb();

  const teacher = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Course Test Teacher', $1, 'test-hash', 'teacher')
     RETURNING id`,
    [teacherEmail]
  );
  teacherId = teacher.rows[0].id;

  const student = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Course Test Student', $1, 'test-hash', 'student')
     RETURNING id`,
    [studentEmail]
  );
  studentId = student.rows[0].id;
});

after(async () => {
  if (courseId) {
    await pool.query('DELETE FROM enrollments WHERE course_id = $1', [courseId]);
    await pool.query('DELETE FROM courses WHERE id = $1', [courseId]);
  }
  await pool.query('DELETE FROM users WHERE id = ANY($1::int[])', [[teacherId, studentId].filter(Boolean)]);
  await pool.end();
});

test('creates courses and records unique student enrollments', async () => {
  const course = await pool.query(
    `INSERT INTO courses (title, description, teacher_id)
     VALUES ('Database Foundations', 'An introductory database course.', $1)
     RETURNING id, published, created_at, updated_at`,
    [teacherId]
  );
  courseId = course.rows[0].id;

  assert.equal(course.rows[0].published, false);
  assert.ok(course.rows[0].created_at);
  assert.ok(course.rows[0].updated_at);

  const enrollment = await pool.query(
    `INSERT INTO enrollments (course_id, student_id)
     VALUES ($1, $2)
     RETURNING enrolled_at`,
    [courseId, studentId]
  );
  assert.ok(enrollment.rows[0].enrolled_at);

  await assert.rejects(
    pool.query(
      'INSERT INTO enrollments (course_id, student_id) VALUES ($1, $2)',
      [courseId, studentId]
    ),
    (error) => error.code === '23505'
  );
});

test('course and enrollment rows require valid related users and courses', async () => {
  await assert.rejects(
    pool.query(
      `INSERT INTO courses (title, description, teacher_id)
       VALUES ('Orphan course', 'No matching teacher.', -1)`
    ),
    (error) => error.code === '23503'
  );

  await assert.rejects(
    pool.query(
      'INSERT INTO enrollments (course_id, student_id) VALUES ($1, -1)',
      [courseId]
    ),
    (error) => error.code === '23503'
  );

  await assert.rejects(
    pool.query(
      'INSERT INTO enrollments (course_id, student_id) VALUES (-1, $1)',
      [studentId]
    ),
    (error) => error.code === '23503'
  );
});
