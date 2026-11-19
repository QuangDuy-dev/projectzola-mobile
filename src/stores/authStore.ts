import { create } from 'zustand';
import type { UserInfoDto } from '../types';

export const AUTH_STORAGE_KEYS = {
  ACCESS_TOKEN: 'zola_access_token',
  REFRESH_TOKEN: 'zola_refresh_token',
  USER: 'zola_auth_user',
} as const;

export interface AuthStorageAdapter {
  getSecureItem: (key: string) => Promise<string | null>;
  setSecureItem: (key: string, value: string) => Promise<void>;
  deleteSecureItem: (key: string) => Promise<void>;
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

function createMemoryAuthStorage(): AuthStorageAdapter {
  const secureMap = new Map<string, string>();
  const asyncMap = new Map<string, string>();
  return {
    getSecureItem: async (key) => secureMap.get(key) ?? null,
    setSecureItem: async (key, value) => {
      secureMap.set(key, value);
    },
    deleteSecureItem: async (key) => {
      secureMap.delete(key);
    },
    getItem: async (key) => asyncMap.get(key) ?? null,
    setItem: async (key, value) => {
      asyncMap.set(key, value);
    },
    removeItem: async (key) => {
      asyncMap.delete(key);
    },
  };
}

function createDefaultAuthStorage(): AuthStorageAdapter {
  const memoryFallback = createMemoryAuthStorage();

  let secureStore: {
    getItemAsync: (key: string) => Promise<string | null>;
    setItemAsync: (key: string, value: string) => Promise<void>;
    deleteItemAsync: (key: string) => Promise<void>;
  } | null = null;

  let asyncStorage: {
    getItem: (key: string) => Promise<string | null>;
    setItem: (key: string, value: string) => Promise<void>;
    removeItem: (key: string) => Promise<void>;
  } | null = null;

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-secure-store');
    if (mod && typeof mod.getItemAsync === 'function') {
      secureStore = mod;
    }
  } catch {
    // Node/Vitest fallback
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage');
    const candidate = mod?.default ?? mod;
    if (candidate && typeof candidate.getItem === 'function') {
      asyncStorage = candidate;
    }
  } catch {
    // Node/Vitest fallback
  }

  return {
    getSecureItem: (key) =>
      secureStore ? secureStore.getItemAsync(key) : memoryFallback.getSecureItem(key),
    setSecureItem: (key, value) =>
      secureStore ? secureStore.setItemAsync(key, value) : memoryFallback.setSecureItem(key, value),
    deleteSecureItem: (key) =>
      secureStore ? secureStore.deleteItemAsync(key) : memoryFallback.deleteSecureItem(key),
    getItem: (key) =>
      asyncStorage ? asyncStorage.getItem(key) : memoryFallback.getItem(key),
    setItem: (key, value) =>
      asyncStorage ? asyncStorage.setItem(key, value) : memoryFallback.setItem(key, value),
    removeItem: (key) =>
      asyncStorage ? asyncStorage.removeItem(key) : memoryFallback.removeItem(key),
  };
}

let storageAdapter: AuthStorageAdapter = createDefaultAuthStorage();
let sessionMutationVersion = 0;

export function setAuthStorageAdapter(adapter: AuthStorageAdapter): void {
  storageAdapter = adapter;
}

export function resetAuthStorageAdapter(): void {
  storageAdapter = createDefaultAuthStorage();
}

export interface AuthState {
  accessToken: string | null;
  token: string | null;
  refreshToken: string | null;
  user: UserInfoDto | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  setAuth: (token: string, user: UserInfoDto, refreshToken?: string | null) => void;
  updateAccessToken: (token: string, refreshToken?: string | null) => void;
  clearAuth: () => void;
  updateUser: (user: Partial<UserInfoDto>) => void;
  verifySession: (token: string, user: UserInfoDto) => void;
  hydrateAuth: () => Promise<void>;
}

function persistTokens(accessToken: string, refreshToken?: string | null): void {
  void storageAdapter.setSecureItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, accessToken).catch((err) => {
    console.warn('Failed to persist accessToken:', err);
  });
  if (refreshToken !== undefined) {
    if (refreshToken) {
      void storageAdapter.setSecureItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN, refreshToken).catch((err) => {
        console.warn('Failed to persist refreshToken:', err);
      });
    } else {
      void storageAdapter.deleteSecureItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN).catch((err) => {
        console.warn('Failed to delete refreshToken:', err);
      });
    }
  }
}

function persistUser(user: UserInfoDto): void {
  void storageAdapter.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(user)).catch((err) => {
    console.warn('Failed to persist auth user:', err);
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  token: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,
  isHydrated: false,

  verifySession: (token, user) => {
    const current = get();
    if (current.token === token && current.user?.id === user.id) {
      current.updateUser(user);
    }
  },

  setAuth: (token: string, user: UserInfoDto, refreshToken?: string | null) => {
    sessionMutationVersion += 1;
    const nextRefreshToken =
      refreshToken !== undefined ? refreshToken : get().refreshToken;

    persistTokens(token, nextRefreshToken);
    persistUser(user);

    set({
      accessToken: token,
      token,
      refreshToken: nextRefreshToken ?? null,
      user,
      isAuthenticated: true,
      isHydrated: true,
    });
  },

  updateAccessToken: (token: string, refreshToken?: string | null) => {
    sessionMutationVersion += 1;
    const nextRefreshToken =
      refreshToken !== undefined ? refreshToken : get().refreshToken;

    persistTokens(token, nextRefreshToken);

    set({
      accessToken: token,
      token,
      refreshToken: nextRefreshToken ?? null,
      isAuthenticated: true,
    });
  },

  clearAuth: () => {
    sessionMutationVersion += 1;
    void storageAdapter.deleteSecureItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN).catch((err) => {
      console.warn('Failed to clear accessToken:', err);
    });
    void storageAdapter.deleteSecureItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN).catch((err) => {
      console.warn('Failed to clear refreshToken:', err);
    });
    void storageAdapter.removeItem(AUTH_STORAGE_KEYS.USER).catch((err) => {
      console.warn('Failed to clear auth user:', err);
    });

    set({
      accessToken: null,
      token: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      isHydrated: true,
    });
  },

  updateUser: (partial: Partial<UserInfoDto>) => {
    set((state) => {
      if (!state.user) return state;
      const updatedUser = { ...state.user, ...partial };
      persistUser(updatedUser);
      return { user: updatedUser };
    });
  },

  hydrateAuth: async () => {
    const versionAtStart = sessionMutationVersion;
    try {
      const [accessToken, refreshToken, rawUser] = await Promise.all([
        storageAdapter.getSecureItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN),
        storageAdapter.getSecureItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN),
        storageAdapter.getItem(AUTH_STORAGE_KEYS.USER),
      ]);

      // Do not overwrite if setAuth/clearAuth happened while reading storage
      if (versionAtStart !== sessionMutationVersion) {
        return;
      }

      if (accessToken && rawUser) {
        const parsedUser = JSON.parse(rawUser) as UserInfoDto;
        if (parsedUser && parsedUser.id) {
          set({
            accessToken,
            token: accessToken,
            refreshToken: refreshToken ?? null,
            user: parsedUser,
            isAuthenticated: true,
            isHydrated: true,
          });
          return;
        }
      }
    } catch (err) {
      console.warn('Failed to hydrate auth from storage:', err);
    }

    if (versionAtStart === sessionMutationVersion) {
      set({ isHydrated: true });
    }
  },
}));
