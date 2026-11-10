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

export interface Question {
  _id: string;
  text: string;
  type: 'mcq' | 'true-false' | 'short';
  options?: string[];
  correctAnswer: string | number;
  marks: number;
}

export interface Exam {
  _id: string;
  title: string;
  course: Course;
  description: string;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  questions: Question[];
  startTime: string;
  endTime: string;
  isPublished: boolean;
  createdBy: User;
}

export interface Submission {
  _id: string;
  exam: Exam;
  student: User;
  answers: { questionId: string; answer: string | number }[];
  score: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
  timeTaken: number;
}

export interface PerformanceData {
  month: string;
  score: number;
  average: number;
}
