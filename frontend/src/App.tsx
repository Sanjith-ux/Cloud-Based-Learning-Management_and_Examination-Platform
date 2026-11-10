import { Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

import StudentDashboard from './pages/student/StudentDashboard';
import MyCourses from './pages/student/MyCourses';
import CourseDetail from './pages/student/CourseDetail';
import ExamList from './pages/student/ExamList';
import TakeExam from './pages/student/TakeExam';
import Results from './pages/student/Results';
import Performance from './pages/student/Performance';

import TeacherDashboard from './pages/teacher/TeacherDashboard';
import ManageCourses from './pages/teacher/ManageCourses';
import CreateCourse from './pages/teacher/CreateCourse';
import ManageExams from './pages/teacher/ManageExams';
import CreateExam from './pages/teacher/CreateExam';
import ViewResults from './pages/teacher/ViewResults';

import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import AdminManageCourses from './pages/admin/ManageCourses';
import SystemStats from './pages/admin/SystemStats';

import { useAuth } from './context/AuthContext';

export default function App() {
  const { user } = useAuth();
  const dash = user?.role === 'teacher' ? '/teacher/dashboard'
             : user?.role === 'admin'   ? '/admin/dashboard'
             : '/student/dashboard';

  return (
    <Routes>
      {/* Auth */}
      <Route element={<AuthLayout />}>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Student */}
      <Route element={<ProtectedRoute roles={['student']}><DashboardLayout /></ProtectedRoute>}>
        <Route path="/student/dashboard"  element={<StudentDashboard />} />
        <Route path="/student/courses"    element={<MyCourses />} />
        <Route path="/student/courses/:id" element={<CourseDetail />} />
        <Route path="/student/exams"      element={<ExamList />} />
        <Route path="/student/results"    element={<Results />} />
        <Route path="/student/performance" element={<Performance />} />
      </Route>

      {/* TakeExam — fullscreen, no DashboardLayout */}
      <Route path="/student/exams/:id/take" element={
        <ProtectedRoute roles={['student']}><TakeExam /></ProtectedRoute>
      } />

      {/* Teacher */}
      <Route element={<ProtectedRoute roles={['teacher']}><DashboardLayout /></ProtectedRoute>}>
        <Route path="/teacher/dashboard"       element={<TeacherDashboard />} />
        <Route path="/teacher/courses"         element={<ManageCourses />} />
        <Route path="/teacher/courses/create"  element={<CreateCourse />} />
        <Route path="/teacher/courses/:id/edit" element={<CreateCourse />} />
        <Route path="/teacher/exams"           element={<ManageExams />} />
        <Route path="/teacher/exams/create"    element={<CreateExam />} />
        <Route path="/teacher/exams/:id/edit"  element={<CreateExam />} />
        <Route path="/teacher/results"         element={<ViewResults />} />
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute roles={['admin']}><DashboardLayout /></ProtectedRoute>}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/users"     element={<ManageUsers />} />
        <Route path="/admin/courses"   element={<AdminManageCourses />} />
        <Route path="/admin/stats"     element={<SystemStats />} />
      </Route>

      {/* Fallback */}
      <Route path="/" element={<Navigate to={user ? dash : '/login'} replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
