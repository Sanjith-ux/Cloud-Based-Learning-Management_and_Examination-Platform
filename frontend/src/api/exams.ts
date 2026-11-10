import { apiClient } from './axios';
import type { ApiResponse, Exam, ExamInput, Submission, SubmitPayload } from '../types';

type Id = number | string;

export const examsApi = {
  getAll: (params?: { courseId?: Id }) => apiClient.get<ApiResponse<Exam[]>>('/exams', { params }),
  getById: (id: Id) => apiClient.get<ApiResponse<Exam>>(`/exams/${id}`),
  create: (data: ExamInput) => apiClient.post<ApiResponse<Exam>>('/exams', data),
  update: (id: Id, data: Partial<Omit<ExamInput, 'course_id'>>) =>
    apiClient.put<ApiResponse<Exam>>(`/exams/${id}`, data),
  delete: (id: Id) => apiClient.delete(`/exams/${id}`),
  setPublished: (id: Id, published: boolean) =>
    apiClient.patch<ApiResponse<Exam>>(`/exams/${id}/publish`, { published }),
  submit: (examId: Id, payload: SubmitPayload) =>
    apiClient.post<ApiResponse<Submission>>(`/exams/${examId}/submit`, payload),
  getSubmissions: (examId: Id) => apiClient.get<ApiResponse<Submission[]>>(`/exams/${examId}/submissions`),
  getMySubmissions: () => apiClient.get<ApiResponse<Submission[]>>('/submissions/my'),
};
