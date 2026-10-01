import { apiClient } from './axios';
import type { Course, Enrollment } from '../types';

export const coursesApi = {
  getAll: (params?: object) => apiClient.get<{ data: Course[]; total: number }>('/courses', { params }),
  getById: (id: string) => apiClient.get<{ data: Course }>(`/courses/${id}`),
  create: (data: Partial<Course>) => apiClient.post<{ data: Course }>('/courses', data),
  update: (id: string, data: Partial<Course>) => apiClient.put<{ data: Course }>(`/courses/${id}`, data),
  delete: (id: string) => apiClient.delete(`/courses/${id}`),
  enroll: (courseId: string) => apiClient.post<{ data: Enrollment }>(`/courses/${courseId}/enroll`),
  getMyEnrollments: () => apiClient.get<{ data: Enrollment[] }>('/enrollments/my'),
  getTeacherCourses: () => apiClient.get<{ data: Course[] }>('/courses/my'),
};
