import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import {
  AUTH_STORAGE_KEYS,
  setAuthStorageAdapter,
  useAuthStore,
  type AuthStorageAdapter,
} from '../stores/authStore';
import type { UserInfoDto } from '../types';

describe('useAuthStore', () => {
  const mockUser: UserInfoDto = {
    id: '11111111-1111-1111-1111-111111111111',
    username: 'testuser',
    displayName: 'Test User',
    email: 'test@example.com',
    role: 'User',
    avatarUrl: null,
  };

  let secureStorage: Record<string, string> = {};
  let asyncStorage: Record<string, string> = {};

  beforeAll(() => {
    const mockAdapter: AuthStorageAdapter = {
      getSecureItem: async (key: string) => secureStorage[key] ?? null,
      setSecureItem: async (key: string, value: string) => {
        secureStorage[key] = value;
      },
      deleteSecureItem: async (key: string) => {
        delete secureStorage[key];
      },
      getItem: async (key: string) => asyncStorage[key] ?? null,
      setItem: async (key: string, value: string) => {
        asyncStorage[key] = value;
      },
      removeItem: async (key: string) => {
        delete asyncStorage[key];
      },
    };
    setAuthStorageAdapter(mockAdapter);
  });

  beforeEach(() => {
    secureStorage = {};
    asyncStorage = {};
    useAuthStore.getState().clearAuth();
  });

  it('starts with cleared/empty state when storage is empty', () => {
    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.token).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('sets auth and persists tokens to SecureStore adapter and user to AsyncStorage adapter', async () => {
    const token = 'fake-jwt-token-12345';
    const refreshToken = 'fake-refresh-token-67890';
    useAuthStore.getState().setAuth(token, mockUser, refreshToken);

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe(token);
    expect(state.token).toBe(token);
    expect(state.refreshToken).toBe(refreshToken);
    expect(state.user).toEqual(mockUser);
    expect(state.isAuthenticated).toBe(true);

    await Promise.resolve();
    expect(secureStorage[AUTH_STORAGE_KEYS.ACCESS_TOKEN]).toBe(token);
    expect(secureStorage[AUTH_STORAGE_KEYS.REFRESH_TOKEN]).toBe(refreshToken);
    const storedUser = JSON.parse(asyncStorage[AUTH_STORAGE_KEYS.USER] || '{}');
    expect(storedUser.username).toBe('testuser');
  });

  it('hydrates persisted session on boot via hydrateAuth', async () => {
    secureStorage[AUTH_STORAGE_KEYS.ACCESS_TOKEN] = 'boot-access-token';
    secureStorage[AUTH_STORAGE_KEYS.REFRESH_TOKEN] = 'boot-refresh-token';
    asyncStorage[AUTH_STORAGE_KEYS.USER] = JSON.stringify(mockUser);

    await useAuthStore.getState().hydrateAuth();

    const state = useAuthStore.getState();
    expect(state.isHydrated).toBe(true);
    expect(state.isAuthenticated).toBe(true);
    expect(state.accessToken).toBe('boot-access-token');
    expect(state.refreshToken).toBe('boot-refresh-token');
    expect(state.user).toEqual(mockUser);
  });

  it('clears auth and removes from storage upon clearAuth', async () => {
    useAuthStore.getState().setAuth('token-to-delete', mockUser, 'refresh-to-delete');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    useAuthStore.getState().clearAuth();
    await Promise.resolve();

    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.token).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(secureStorage[AUTH_STORAGE_KEYS.ACCESS_TOKEN]).toBeUndefined();
    expect(secureStorage[AUTH_STORAGE_KEYS.REFRESH_TOKEN]).toBeUndefined();
    expect(asyncStorage[AUTH_STORAGE_KEYS.USER]).toBeUndefined();
  });

  it('updates partial user info without modifying tokens', () => {
    useAuthStore.getState().setAuth('keep-this-token', mockUser, 'keep-refresh-token');

    useAuthStore.getState().updateUser({
      displayName: 'Updated Display Name',
      bio: 'New bio content',
    });

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe('keep-this-token');
    expect(state.refreshToken).toBe('keep-refresh-token');
    expect(state.user?.displayName).toBe('Updated Display Name');
    expect(state.user?.bio).toBe('New bio content');
    expect(state.user?.username).toBe('testuser');
  });

  it('ignores an old verification after another account logs in', () => {
    const accountB = { ...mockUser, id: 'account-b', username: 'user-b' };
    useAuthStore.getState().setAuth('token-a', mockUser);
    useAuthStore.getState().setAuth('token-b', accountB);
    useAuthStore.getState().verifySession('token-a', mockUser);
    expect(useAuthStore.getState().user).toEqual(accountB);
    expect(useAuthStore.getState().token).toBe('token-b');
  });

  it('rejects a different identity returned for the active token', () => {
    useAuthStore.getState().setAuth('token-a', mockUser);
    useAuthStore.getState().verifySession('token-a', { ...mockUser, id: 'account-b' });
    expect(useAuthStore.getState().user).toEqual(mockUser);
  });

  it('does not restore a logged out session from an old response', () => {
    useAuthStore.getState().setAuth('token-a', mockUser);
    useAuthStore.getState().clearAuth();
    useAuthStore.getState().verifySession('token-a', mockUser);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
