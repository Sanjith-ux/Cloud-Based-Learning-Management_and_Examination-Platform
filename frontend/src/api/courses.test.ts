import { afterEach, describe, expect, it, vi } from 'vitest';

const { apiClient } = vi.hoisted(() => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('./axios', () => ({ apiClient }));

import { coursesApi } from './courses';

afterEach(() => vi.clearAllMocks());

describe('coursesApi', () => {
  it('uses the role-aware course collection endpoint', () => {
    coursesApi.getAll();
    expect(apiClient.get).toHaveBeenCalledWith('/courses');
  });

  it('uses the student enrolled-courses endpoint', () => {
    coursesApi.getMyEnrollments();
    expect(apiClient.get).toHaveBeenCalledWith('/students/me/courses');
  });

  it('uses the course detail endpoint', () => {
    coursesApi.getById(17);
    expect(apiClient.get).toHaveBeenCalledWith('/courses/17');
  });

  it('creates a course with supported fields', () => {
    const input = { title: 'Course title', description: 'Course description', published: false };
    coursesApi.create(input);
    expect(apiClient.post).toHaveBeenCalledWith('/courses', input);
  });

  it('updates, deletes, and enrolls through the backend routes', () => {
    coursesApi.update(17, { published: true });
    coursesApi.delete(17);
    coursesApi.enroll(17);

    expect(apiClient.put).toHaveBeenCalledWith('/courses/17', { published: true });
    expect(apiClient.delete).toHaveBeenCalledWith('/courses/17');
    expect(apiClient.post).toHaveBeenCalledWith('/courses/17/enroll');
  });
});
