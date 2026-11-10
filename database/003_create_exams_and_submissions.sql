CREATE TABLE IF NOT EXISTS exams (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  duration INTEGER NOT NULL CHECK (duration > 0),            -- minutes
  passing_marks INTEGER NOT NULL CHECK (passing_marks >= 0),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT exams_time_window_check CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS exams_course_id_idx ON exams(course_id);

-- Questions belong to an exam and are removed with it
CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('mcq', 'true-false', 'short')),
  options JSONB,                     -- MCQ only: array of option strings
  correct_answer TEXT NOT NULL DEFAULT '', -- MCQ: option index, true-false: True/False, short: expected text or '' for manual review
  marks INTEGER NOT NULL CHECK (marks > 0)
);

CREATE INDEX IF NOT EXISTS questions_exam_id_idx ON questions(exam_id);

-- No ON DELETE CASCADE: an exam with submissions cannot be deleted
CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id),
  student_id INTEGER NOT NULL REFERENCES users(id),
  score INTEGER NOT NULL DEFAULT 0,
  total_marks INTEGER NOT NULL,
  percentage DOUBLE PRECISION NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  needs_review BOOLEAN NOT NULL DEFAULT FALSE,  -- has short answers with no expected answer
  time_taken INTEGER NOT NULL DEFAULT 0,        -- seconds
  violations JSONB NOT NULL DEFAULT '[]',
  submitted_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT submissions_exam_student_unique UNIQUE (exam_id, student_id)
);

CREATE INDEX IF NOT EXISTS submissions_student_id_idx ON submissions(student_id);

CREATE TABLE IF NOT EXISTS submission_answers (
  id SERIAL PRIMARY KEY,
  submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  answer TEXT NOT NULL DEFAULT '',
  is_correct BOOLEAN,                -- NULL = waiting for manual review
  marks_awarded INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT submission_answers_unique UNIQUE (submission_id, question_id)
);
