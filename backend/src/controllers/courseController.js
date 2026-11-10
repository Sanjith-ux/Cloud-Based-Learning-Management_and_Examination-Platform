const pool = require('../config/database');

const COURSE_FIELDS = ['title', 'description', 'published'];

function validCourseId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'Invalid course ID' });
  }
  req.courseId = id;
  next();
}

function parseCourseInput(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object' };
  }

  const unknownFields = Object.keys(body).filter((field) => !COURSE_FIELDS.includes(field));
  if (unknownFields.length) {
    return { error: `Unsupported course field: ${unknownFields[0]}` };
  }

  const values = {};
  for (const field of ['title', 'description']) {
    if (body[field] === undefined) {
      if (!partial) return { error: `${field} is required` };
      continue;
    }
    if (typeof body[field] !== 'string' || !body[field].trim()) {
      return { error: `${field} is required` };
    }
    values[field] = body[field].trim();
  }

  if (values.title?.length > 200) {
    return { error: 'title must be 200 characters or fewer' };
  }
  if (body.published !== undefined) {
    if (typeof body.published !== 'boolean') {
      return { error: 'published must be a boolean' };
    }
    values.published = body.published;
  } else if (!partial) {
    values.published = false;
  }

  if (partial && Object.keys(values).length === 0) {
    return { error: 'At least one course field is required' };
  }
  return { values };
}

function sendError(res, error, operation) {
  console.error(`${operation} error:`, error.message);
  return res.status(500).json({ success: false, message: 'Something went wrong' });
}

async function createCourse(req, res) {
  const { values, error } = parseCourseInput(req.body);
  if (error) return res.status(400).json({ success: false, message: error });

  try {
    const result = await pool.query(
      `INSERT INTO courses (title, description, teacher_id, published)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, description, teacher_id, published, created_at, updated_at`,
      [values.title, values.description, req.user.id, values.published]
    );
    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    return sendError(res, error, 'Create course');
  }
}

async function getCourses(req, res) {
  const teacher = req.user.role === 'teacher';
  try {
    const result = await pool.query(
      `SELECT id, title, description, teacher_id, published, created_at, updated_at
       FROM courses
       WHERE ${teacher ? 'teacher_id = $1' : 'published = TRUE'}
       ORDER BY created_at DESC, id DESC`,
      teacher ? [req.user.id] : []
    );
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    return sendError(res, error, 'Get courses');
  }
}

async function getCourse(req, res) {
  const isTeacher = req.user.role === 'teacher';
  try {
    const result = await pool.query(
      `SELECT id, title, description, teacher_id, published, created_at, updated_at
       FROM courses
       WHERE id = $1
         AND (published = TRUE OR ($2::boolean AND teacher_id = $3))`,
      [req.courseId, isTeacher, req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    return sendError(res, error, 'Get course');
  }
}

async function updateCourse(req, res) {
  const { values, error } = parseCourseInput(req.body, { partial: true });
  if (error) return res.status(400).json({ success: false, message: error });

  const fields = Object.keys(values);
  const assignments = fields.map((field, index) => `${field} = $${index + 1}`);
  assignments.push('updated_at = NOW()');
  const parameters = fields.map((field) => values[field]);
  parameters.push(req.courseId, req.user.id);

  try {
    const result = await pool.query(
      `UPDATE courses
       SET ${assignments.join(', ')}
       WHERE id = $${parameters.length - 1} AND teacher_id = $${parameters.length}
       RETURNING id, title, description, teacher_id, published, created_at, updated_at`,
      parameters
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    return sendError(res, error, 'Update course');
  }
}

async function deleteCourse(req, res) {
  try {
    const result = await pool.query(
      'DELETE FROM courses WHERE id = $1 AND teacher_id = $2 RETURNING id',
      [req.courseId, req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    return res.status(204).end();
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({
        success: false,
        message: 'Course cannot be deleted while it has enrolled students or exams',
      });
    }
    return sendError(res, error, 'Delete course');
  }
}

async function enroll(req, res) {
  try {
    const course = await pool.query(
      'SELECT id, published FROM courses WHERE id = $1',
      [req.courseId]
    );
    if (!course.rows.length || !course.rows[0].published) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const result = await pool.query(
      `INSERT INTO enrollments (course_id, student_id)
       VALUES ($1, $2)
       RETURNING id, course_id, student_id, enrolled_at`,
      [req.courseId, req.user.id]
    );
    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'Already enrolled in this course' });
    }
    return sendError(res, error, 'Enroll in course');
  }
}

async function getMyCourses(req, res) {
  try {
    const result = await pool.query(
      `SELECT c.id, c.title, c.description, c.teacher_id, c.published,
              c.created_at, c.updated_at, e.enrolled_at
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = $1
       ORDER BY e.enrolled_at DESC, c.id DESC`,
      [req.user.id]
    );
    return res.json({ success: true, data: result.rows });
  } catch (error) {
    return sendError(res, error, 'Get enrolled courses');
  }
}

module.exports = {
  validCourseId,
  createCourse,
  getCourses,
  getCourse,
  updateCourse,
  deleteCourse,
  enroll,
  getMyCourses,
};
