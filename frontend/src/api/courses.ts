import { apiClient } from './axios';
import type { ApiResponse, Course, EnrolledCourse, Enrollment } from '../types';

export interface CourseInput {
  title: string;
  description: string;
  published?: boolean;
}

export const coursesApi = {
  getAll: () => apiClient.get<ApiResponse<Course[]>>('/courses'),
  getById: (id: number | string) => apiClient.get<ApiResponse<Course>>(`/courses/${id}`),
  create: (data: CourseInput) => apiClient.post<ApiResponse<Course>>('/courses', data),
  update: (id: number | string, data: Partial<CourseInput>) =>
    apiClient.put<ApiResponse<Course>>(`/courses/${id}`, data),
  delete: (id: number | string) => apiClient.delete(`/courses/${id}`),
  enroll: (courseId: number | string) =>
    apiClient.post<ApiResponse<Enrollment>>(`/courses/${courseId}/enroll`),
  getMyEnrollments: () => apiClient.get<ApiResponse<EnrolledCourse[]>>('/students/me/courses'),
  getTeacherCourses: () => coursesApi.getAll(),
};
