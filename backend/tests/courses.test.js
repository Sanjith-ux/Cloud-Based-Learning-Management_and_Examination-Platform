const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';

const app = require('../src/server');
const pool = require('../src/config/database');
const initDb = require('../src/scripts/initDb');

const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const password = 'CourseTest123';
const accounts = {
  teacher: { name: 'Course Teacher', email: `teacher-${suffix}@example.com`, role: 'teacher' },
  otherTeacher: { name: 'Other Teacher', email: `other-teacher-${suffix}@example.com`, role: 'teacher' },
  student: { name: 'Course Student', email: `student-${suffix}@example.com`, role: 'student' },
  otherStudent: { name: 'Other Student', email: `other-student-${suffix}@example.com`, role: 'student' },
};
const tokens = {};
const createdCourseIds = [];
let server;
let baseUrl;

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

async function createCourse(token, { title, published = false } = {}) {
  const result = await api('/api/courses', {
    method: 'POST',
    token,
    body: {
      title: title || `Course ${createdCourseIds.length + 1}`,
      description: 'A course created for API testing.',
      published,
    },
  });
  if (result.status === 201) createdCourseIds.push(result.data.data.id);
  return result;
}

before(async () => {
  await initDb();
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  for (const [key, account] of Object.entries(accounts)) {
    const response = await api('/api/auth/register', {
      method: 'POST',
      body: { ...account, password },
    });
    assert.equal(response.status, 201);
    tokens[key] = response.data.token;
  }
});

after(async () => {
  if (createdCourseIds.length) {
    await pool.query('DELETE FROM enrollments WHERE course_id = ANY($1::int[])', [createdCourseIds]);
    await pool.query('DELETE FROM courses WHERE id = ANY($1::int[])', [createdCourseIds]);
  }
  const emails = Object.values(accounts).map((account) => account.email);
  await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [emails]);
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('unauthenticated course and student-course requests are rejected', async () => {
  const requests = [
    api('/api/courses', { method: 'POST', body: { title: 'A course', description: 'Details' } }),
    api('/api/courses'),
    api('/api/courses/1'),
    api('/api/courses/1', { method: 'PUT', body: { title: 'Updated' } }),
    api('/api/courses/1', { method: 'DELETE' }),
    api('/api/courses/1/enroll', { method: 'POST' }),
    api('/api/students/me/courses'),
  ];
  const results = await Promise.all(requests);
  for (const result of results) assert.equal(result.status, 401);
});

test('teacher creates courses as self and student cannot create', async () => {
  const created = await createCourse(tokens.teacher, { title: 'Published Course', published: true });
  assert.equal(created.status, 201);
  assert.equal(created.data.data.teacher_id, Number(JSON.parse(Buffer.from(tokens.teacher.split('.')[1], 'base64').toString()).id));
  assert.equal(created.data.data.published, true);

  const rejected = await api('/api/courses', {
    method: 'POST',
    token: tokens.student,
    body: { title: 'Student Course', description: 'Should not be created', published: true },
  });
  assert.equal(rejected.status, 403);
});

test('request validation rejects missing fields, invalid booleans, and invalid course IDs', async () => {
  const missingDescription = await api('/api/courses', {
    method: 'POST',
    token: tokens.teacher,
    body: { title: 'Missing description' },
  });
  assert.equal(missingDescription.status, 400);

  const invalidPublished = await api('/api/courses', {
    method: 'POST',
    token: tokens.teacher,
    body: { title: 'Invalid status', description: 'Description', published: 'true' },
  });
  assert.equal(invalidPublished.status, 400);

  const invalidId = await api('/api/courses/not-an-id', { token: tokens.teacher });
  assert.equal(invalidId.status, 400);

  const clientTeacherId = await api('/api/courses', {
    method: 'POST',
    token: tokens.teacher,
    body: { title: 'Spoofed owner', description: 'Description', teacher_id: 1 },
  });
  assert.equal(clientTeacherId.status, 400);
});

test('teachers can list their courses and cannot modify another teacher course', async () => {
  const own = await createCourse(tokens.teacher, { title: 'Teacher Own Draft' });
  const foreign = await createCourse(tokens.otherTeacher, { title: 'Another Teacher Draft' });

  const ownList = await api('/api/courses', { token: tokens.teacher });
  assert.ok(ownList.data.data.some((course) => course.id === own.data.data.id));
  assert.ok(!ownList.data.data.some((course) => course.id === foreign.data.data.id));

  const update = await api(`/api/courses/${foreign.data.data.id}`, {
    method: 'PUT',
    token: tokens.teacher,
    body: { title: 'Should not update' },
  });
  assert.equal(update.status, 404);
  const deletion = await api(`/api/courses/${foreign.data.data.id}`, {
    method: 'DELETE',
    token: tokens.teacher,
  });
  assert.equal(deletion.status, 404);
});

test('teacher can update and delete their own course', async () => {
  const created = await createCourse(tokens.teacher, { title: 'Course to update' });
  const updated = await api(`/api/courses/${created.data.data.id}`, {
    method: 'PUT',
    token: tokens.teacher,
    body: { title: 'Updated course', published: true },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.data.title, 'Updated course');
  assert.equal(updated.data.data.published, true);

  const deleted = await api(`/api/courses/${created.data.data.id}`, {
    method: 'DELETE',
    token: tokens.teacher,
  });
  assert.equal(deleted.status, 204);
  createdCourseIds.splice(createdCourseIds.indexOf(created.data.data.id), 1);
});

test('students can view published courses but not unpublished courses', async () => {
  const published = await createCourse(tokens.teacher, { title: 'Visible Course', published: true });
  const unpublished = await createCourse(tokens.teacher, { title: 'Hidden Course' });

  const list = await api('/api/courses', { token: tokens.student });
  assert.ok(list.data.data.some((course) => course.id === published.data.data.id));
  assert.ok(!list.data.data.some((course) => course.id === unpublished.data.data.id));

  const visible = await api(`/api/courses/${published.data.data.id}`, { token: tokens.student });
  assert.equal(visible.status, 200);
  const hidden = await api(`/api/courses/${unpublished.data.data.id}`, { token: tokens.student });
  assert.equal(hidden.status, 404);

  const studentUpdate = await api(`/api/courses/${published.data.data.id}`, {
    method: 'PUT',
    token: tokens.student,
    body: { published: false },
  });
  assert.equal(studentUpdate.status, 403);
});

test('students can enroll in published courses once and list enrolled courses', async () => {
  const published = await createCourse(tokens.teacher, { title: 'Enroll-able Course', published: true });
  const enrollment = await api(`/api/courses/${published.data.data.id}/enroll`, {
    method: 'POST',
    token: tokens.student,
  });
  assert.equal(enrollment.status, 201);
  assert.equal(enrollment.data.data.student_id, Number(JSON.parse(Buffer.from(tokens.student.split('.')[1], 'base64').toString()).id));

  const duplicate = await api(`/api/courses/${published.data.data.id}/enroll`, {
    method: 'POST',
    token: tokens.student,
  });
  assert.equal(duplicate.status, 409);

  const myCourses = await api('/api/students/me/courses', { token: tokens.student });
  assert.ok(myCourses.data.data.some((course) => course.id === published.data.data.id));

  const unpublished = await createCourse(tokens.teacher, { title: 'Not Enroll-able' });
  const cannotEnroll = await api(`/api/courses/${unpublished.data.data.id}/enroll`, {
    method: 'POST',
    token: tokens.student,
  });
  assert.equal(cannotEnroll.status, 404);

  const teacherCannotEnroll = await api(`/api/courses/${published.data.data.id}/enroll`, {
    method: 'POST',
    token: tokens.teacher,
  });
  assert.equal(teacherCannotEnroll.status, 403);
});

test('course deletion with enrollments returns conflict', async () => {
  const published = await createCourse(tokens.teacher, { title: 'Enrolled Course', published: true });
  const enrolled = await api(`/api/courses/${published.data.data.id}/enroll`, {
    method: 'POST',
    token: tokens.otherStudent,
  });
  assert.equal(enrolled.status, 201);

  const deleted = await api(`/api/courses/${published.data.data.id}`, {
    method: 'DELETE',
    token: tokens.teacher,
  });
  assert.equal(deleted.status, 409);
});
