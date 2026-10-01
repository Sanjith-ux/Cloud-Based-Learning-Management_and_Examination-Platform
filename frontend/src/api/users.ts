import { apiClient } from './axios';
import type { User } from '../types';

export const usersApi = {
  getAll: (params?: object) => apiClient.get<{ data: User[]; total: number }>('/users', { params }),
  getById: (id: string) => apiClient.get<{ data: User }>(`/users/${id}`),
  update: (id: string, data: Partial<User>) => apiClient.put<{ data: User }>(`/users/${id}`, data),
  delete: (id: string) => apiClient.delete(`/users/${id}`),
  getStats: () => apiClient.get<{ data: { total: number; students: number; teachers: number; admins: number } }>('/users/stats'),
  getAdminStats: () => apiClient.get<{ data: object }>('/admin/dashboard'),
};
