import { apiClient } from './axios';
import type { User } from '../types';

export const authApi = {
  login: (data: { email: string; password: string }) =>
    apiClient.post<{ token: string; user: User }>('/auth/login', data),
  register: (data: { name: string; email: string; password: string; role: string }) =>
    apiClient.post<{ token: string; user: User }>('/auth/register', data),
  getProfile: () => apiClient.get<User>('/auth/me'),
  updateProfile: (data: Partial<User>) => apiClient.put<User>('/auth/profile', data),
};
