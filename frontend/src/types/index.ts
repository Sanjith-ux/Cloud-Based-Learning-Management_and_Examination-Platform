export type Role = 'student' | 'teacher' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  bio?: string;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  teacher_id: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: number;
  course_id: number;
  student_id: number;
  enrolled_at: string;
}

export type EnrolledCourse = Course & Pick<Enrollment, 'enrolled_at'>;

export type QuestionType = 'mcq' | 'true-false' | 'short';

export interface Question {
  id: number;
  position: number;
  text: string;
  type: QuestionType;
  options: string[] | null;
  marks: number;
  /** Only sent to the teacher who owns the exam. MCQ: option index as text */
  correct_answer?: string;
}

export type ExamStatus = 'upcoming' | 'open' | 'closed';

export interface Exam {
  id: number;
  course_id: number;
  course_title: string;
  teacher_id: number;
  title: string;
  description: string;
  /** Minutes */
  duration: number;
  passing_marks: number;
  total_marks: number;
  question_count: number;
  submission_count: number;
  start_time: string;
  end_time: string;
  published: boolean;
  status: ExamStatus;
  created_at: string;
  updated_at: string;
  /** Only for students: set once they have submitted */
  submission_id?: number | null;
  /** Included by GET /exams/:id (students only get them while the exam is open) */
  questions?: Question[];
}

export interface QuestionInput {
  text: string;
  type: QuestionType;
  options?: string[];
  correct_answer?: string | number;
  marks: number;
}

export interface ExamInput {
  title: string;
  description: string;
  course_id: number;
  duration: number;
  passing_marks: number;
  start_time: string;
  end_time: string;
  questions: QuestionInput[];
}

export interface SubmissionAnswer {
  question_id: number;
  position: number;
  text: string;
  type: QuestionType;
  options: string[] | null;
  marks: number;
  answer: string;
  /** The fields below are only sent once the exam has closed (or to the teacher) */
  is_correct?: boolean | null;
  marks_awarded?: number;
  correct_answer?: string;
}

export interface Submission {
  id: number;
  exam_id: number;
  exam_title: string;
  course_id: number;
  course_title: string;
  student_id: number;
  student_name: string;
  student_email: string;
  score: number;
  total_marks: number;
  percentage: number;
  passed: boolean;
  needs_review: boolean;
  /** Seconds */
  time_taken: number;
  violations: string[];
  submitted_at: string;
  /** Only from GET /results/:id */
  answers?: SubmissionAnswer[];
  answers_revealed?: boolean;
}

export interface SubmitPayload {
  answers: { questionId: number; answer: string | number }[];
  timeTaken: number;
  violations?: string[];
}

export interface PerformanceData {
  /** YYYY-MM */
  month: string;
  score: number;
  average: number;
}
