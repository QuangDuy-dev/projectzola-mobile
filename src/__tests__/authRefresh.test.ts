import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '../services/api/apiClient';
import { setAuthStorageAdapter, useAuthStore, type AuthStorageAdapter } from '../stores/authStore';
import type { UserInfoDto } from '../types';

const mockUser: UserInfoDto = {
  id: '11111111-1111-1111-1111-111111111111',
  username: 'testuser',
  displayName: 'Test User',
  email: 'test@example.com',
  role: 'User',
  avatarUrl: null,
};

function make401(config: InternalAxiosRequestConfig) {
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
    status: 401,
    statusText: 'Unauthorized',
    data: { success: false, message: 'Unauthorized' },
    headers: new AxiosHeaders(),
    config,
  });
}

function createMemoryAdapter(): AuthStorageAdapter {
  const secure = new Map<string, string>();
  const asyncStore = new Map<string, string>();
  return {
    getSecureItem: async (k) => secure.get(k) ?? null,
    setSecureItem: async (k, v) => {
      secure.set(k, v);
    },
    deleteSecureItem: async (k) => {
      secure.delete(k);
    },
    getItem: async (k) => asyncStore.get(k) ?? null,
    setItem: async (k, v) => {
      asyncStore.set(k, v);
    },
    removeItem: async (k) => {
      asyncStore.delete(k);
    },
  };
}

describe('apiClient 401 single-flight refresh queue', () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeAll(() => {
    setAuthStorageAdapter(createMemoryAdapter());
  });

  beforeEach(() => {
    useAuthStore.getState().clearAuth();
    useAuthStore.getState().setAuth('expired-token', mockUser, 'refresh-token-1');
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    vi.restoreAllMocks();
  });

  it('enables withCredentials and ngrok-skip-browser-warning header by default', () => {
    expect(apiClient.defaults.withCredentials).toBe(true);
    expect(apiClient.defaults.headers['ngrok-skip-browser-warning']).toBe('true');
  });

  it('strips Content-Type header when sending FormData', async () => {
    let capturedContentType: unknown = 'not-checked';
    let capturedNgrokHeader: unknown = null;

    apiClient.defaults.adapter = async (config) => {
      capturedNgrokHeader =
        config.headers?.get?.('ngrok-skip-browser-warning') ??
        (config.headers as Record<string, unknown>)['ngrok-skip-browser-warning'];
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: { success: true, message: 'OK', data: null },
      };
    };

    const formData = new FormData();
    formData.append('content', 'hello');
    await apiClient.post('/api/posts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: [
        (data, headers) => {
          capturedContentType =
            headers?.get?.('Content-Type') ??
            (headers as Record<string, unknown>)?.['Content-Type'];
          return data;
        },
      ],
    });

    expect(capturedContentType).toBeUndefined();
    expect(capturedNgrokHeader).toBe('true');
  });

  it('executes a single refresh call for concurrent 401s and replays all queued requests with the new token', async () => {
    let refreshCount = 0;
    let refreshBody: string | undefined;

    const adapter: AxiosAdapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/api/auth/refresh')) {
        refreshCount += 1;
        refreshBody = typeof config.data === 'string' ? config.data : JSON.stringify(config.data);
        await new Promise((r) => setTimeout(r, 15));
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: {
            success: true,
            message: 'Refreshed',
            data: {
              accessToken: 'fresh-token',
              refreshToken: 'refresh-token-2',
              expiration: '2026-12-01T00:00:00Z',
              user: mockUser,
            },
          },
        };
      }

      const authHeader = config.headers?.Authorization;
      if (authHeader === 'Bearer expired-token') {
        throw make401(config);
      }

      if (authHeader === 'Bearer fresh-token') {
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: { success: true, message: 'OK', data: { path: url } },
        };
      }

      throw make401(config);
    };

    apiClient.defaults.adapter = adapter;

    const [r1, r2, r3] = await Promise.all([
      apiClient.get('/api/posts'),
      apiClient.get('/api/notifications/unread-count'),
      apiClient.get('/api/auth/me'),
    ]);

    expect(refreshCount).toBe(1);
    expect(refreshBody).toContain('refresh-token-1');
    expect(r1.data.data.path).toBe('/api/posts');
    expect(r2.data.data.path).toBe('/api/notifications/unread-count');
    expect(r3.data.data.path).toBe('/api/auth/me');
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
    expect(useAuthStore.getState().refreshToken).toBe('refresh-token-2');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('clears auth and rejects queued requests when refresh fails', async () => {
    let refreshCount = 0;

    apiClient.defaults.adapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/api/auth/refresh')) {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 10));
        throw make401(config);
      }
      throw make401(config);
    };

    const results = await Promise.allSettled([
      apiClient.get('/api/posts'),
      apiClient.get('/api/conversations'),
    ]);

    expect(refreshCount).toBe(1);
    expect(results[0].status).toBe('rejected');
    expect(results[1].status).toBe('rejected');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it('does not wipe a newer login when an older refresh fails (tokenAtStart guard)', async () => {
    const accountB: UserInfoDto = { ...mockUser, id: '22222222-2222-2222-2222-222222222222', username: 'userb' };
    let rejectRefresh!: () => void;
    let refreshStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      refreshStarted = resolve;
    });

    apiClient.defaults.adapter = (config) => {
      const url = config.url ?? '';
      if (url.includes('/api/auth/refresh')) {
        return new Promise((_resolve, reject) => {
          rejectRefresh = () => reject(make401(config));
          refreshStarted();
        });
      }
      return Promise.reject(make401(config));
    };

    const pending = apiClient.get('/api/posts').catch((err) => err);
    await started;

    // Account B logs in while Account A's refresh is still in-flight
    useAuthStore.getState().setAuth('token-b', accountB, 'refresh-b');
    rejectRefresh();
    await pending;

    expect(useAuthStore.getState().accessToken).toBe('token-b');
    expect(useAuthStore.getState().user?.id).toBe(accountB.id);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('does not trigger refresh when /api/auth/login returns 401', async () => {
    let refreshCount = 0;

    apiClient.defaults.adapter = async (config) => {
      if ((config.url ?? '').includes('/api/auth/refresh')) {
        refreshCount += 1;
      }
      throw make401(config);
    };

    await expect(
      apiClient.post('/api/auth/login', { username: 'u', password: 'wrong' })
    ).rejects.toThrow();

    expect(refreshCount).toBe(0);
  });

  it('does not loop infinitely if retried request also returns 401', async () => {
    let refreshCount = 0;
    let endpointCalls = 0;

    apiClient.defaults.adapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/api/auth/refresh')) {
        refreshCount += 1;
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: {
            success: true,
            message: 'Refreshed',
            data: {
              accessToken: 'still-rejected-token',
              expiration: '2026-12-01T00:00:00Z',
              user: mockUser,
            },
          },
        };
      }
      endpointCalls += 1;
      throw make401(config);
    };

    await expect(apiClient.get('/api/posts')).rejects.toThrow();

    expect(refreshCount).toBe(1);
    expect(endpointCalls).toBe(2);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
