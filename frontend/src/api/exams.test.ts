import { afterEach, describe, expect, it, vi } from 'vitest';

const { apiClient } = vi.hoisted(() => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

vi.mock('./axios', () => ({ apiClient }));

import { examsApi } from './exams';
import { resultsApi } from './results';

afterEach(() => vi.clearAllMocks());

describe('examsApi', () => {
  it('lists exams with an optional course filter', () => {
    examsApi.getAll({ courseId: 3 });
    expect(apiClient.get).toHaveBeenCalledWith('/exams', { params: { courseId: 3 } });
  });

  it('publishes and unpublishes with an explicit flag', () => {
    examsApi.setPublished(5, false);
    expect(apiClient.patch).toHaveBeenCalledWith('/exams/5/publish', { published: false });
  });

  it('submits answers to the exam submit endpoint', () => {
    const payload = { answers: [{ questionId: 1, answer: 2 }], timeTaken: 60, violations: [] };
    examsApi.submit(7, payload);
    expect(apiClient.post).toHaveBeenCalledWith('/exams/7/submit', payload);
  });

  it('loads submissions for one exam', () => {
    examsApi.getSubmissions(7);
    expect(apiClient.get).toHaveBeenCalledWith('/exams/7/submissions');
  });
});

describe('resultsApi', () => {
  it('uses the student result endpoints', () => {
    resultsApi.getMyResults();
    resultsApi.getResultById(9);
    resultsApi.getPerformance();
    expect(apiClient.get).toHaveBeenNthCalledWith(1, '/results/my');
    expect(apiClient.get).toHaveBeenNthCalledWith(2, '/results/9');
    expect(apiClient.get).toHaveBeenNthCalledWith(3, '/results/performance');
  });
});
