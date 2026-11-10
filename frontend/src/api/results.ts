import { apiClient } from './axios';
import type { Submission, PerformanceData } from '../types';

export const resultsApi = {
  getMyResults: () => apiClient.get<{ data: Submission[] }>('/results/my'),
  getResultById: (id: string) => apiClient.get<{ data: Submission }>(`/results/${id}`),
  getPerformance: () => apiClient.get<{ data: PerformanceData[] }>('/results/performance'),
  getCourseResults: (courseId: string) => apiClient.get<{ data: Submission[] }>(`/results/course/${courseId}`),
};
