export type Role = 'student' | 'teacher' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  bio?: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
}

export interface Course {
  _id: string;
  title: string;
  description: string;
  instructor: User;
  thumbnail?: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  duration: string;
  enrolledCount: number;
  rating: number;
  materials: Material[];
  isPublished: boolean;
  createdAt: string;
}

export interface Material {
  _id: string;
  title: string;
  type: 'video' | 'pdf' | 'link' | 'text';
  url: string;
  duration?: string;
  order: number;
}

export interface Enrollment {
  _id: string;
  student: User;
  course: Course;
  progress: number;
  enrolledAt: string;
  completedAt?: string;
}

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
