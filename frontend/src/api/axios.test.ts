import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AxiosAdapter } from 'axios';
import { apiClient } from './axios';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiClient authentication', () => {
  it('adds the saved JWT to protected requests', async () => {
    vi.stubGlobal('localStorage', { getItem: vi.fn().mockReturnValue('test-token') });
    let authorization: unknown;
    const adapter: AxiosAdapter = async (config) => {
      authorization = config.headers.get('Authorization');
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };

    await apiClient.get('/courses', { adapter });
    expect(authorization).toBe('Bearer test-token');
  });

  it('does not add the saved JWT to login requests', async () => {
    vi.stubGlobal('localStorage', { getItem: vi.fn().mockReturnValue('test-token') });
    let authorization: unknown;
    const adapter: AxiosAdapter = async (config) => {
      authorization = config.headers.get('Authorization');
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };

    await apiClient.post('/auth/login', {}, { adapter });
    expect(authorization).toBeUndefined();
  });
});
