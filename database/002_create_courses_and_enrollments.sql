CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enrollments (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  student_id INTEGER NOT NULL REFERENCES users(id),
  enrolled_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT enrollments_course_student_unique UNIQUE (course_id, student_id)
);

CREATE INDEX IF NOT EXISTS enrollments_student_id_idx ON enrollments(student_id);
