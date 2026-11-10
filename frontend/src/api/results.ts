import { apiClient } from './axios';
import type { ApiResponse, PerformanceData, Submission } from '../types';

type Id = number | string;

export const resultsApi = {
  getMyResults: () => apiClient.get<ApiResponse<Submission[]>>('/results/my'),
  getResultById: (id: Id) => apiClient.get<ApiResponse<Submission>>(`/results/${id}`),
  getPerformance: () => apiClient.get<ApiResponse<PerformanceData[]>>('/results/performance'),
  getCourseResults: (courseId: Id) => apiClient.get<ApiResponse<Submission[]>>(`/results/course/${courseId}`),
};
