import { apiClient } from './axios';
import type { Exam, Submission } from '../types';

export const examsApi = {
  getAll: (params?: object) => apiClient.get<{ data: Exam[] }>('/exams', { params }),
  getById: (id: string) => apiClient.get<{ data: Exam }>(`/exams/${id}`),
  create: (data: Partial<Exam> & { questions?: object[] }) => apiClient.post<{ data: Exam }>('/exams', data),
  update: (id: string, data: Partial<Exam>) => apiClient.put<{ data: Exam }>(`/exams/${id}`, data),
  delete: (id: string) => apiClient.delete(`/exams/${id}`),
  publish: (id: string) => apiClient.patch(`/exams/${id}/publish`),
  submit: (examId: string, payload: { answers: object[]; timeTaken: number; violations?: string[] }) =>
    apiClient.post<{ data: Submission }>(`/exams/${examId}/submit`, payload),
  getSubmissions: (examId: string) => apiClient.get<{ data: Submission[] }>(`/exams/${examId}/submissions`),
  getMySubmissions: () => apiClient.get<{ data: Submission[] }>('/submissions/my'),
};
