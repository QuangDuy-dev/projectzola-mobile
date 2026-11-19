export interface AsyncKeyValueStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

const API_BASE_URL_STORAGE_KEY = 'zola_api_base_url';

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function createMemoryAsyncStorage(): AsyncKeyValueStorage {
  const store = new Map<string, string>();
  return {
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    removeItem: async (key) => {
      store.delete(key);
    },
  };
}

function getDefaultAsyncStorage(): AsyncKeyValueStorage {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage');
    const storage = mod?.default ?? mod;
    if (storage && typeof storage.getItem === 'function') {
      return storage as AsyncKeyValueStorage;
    }
  } catch {
    // Fallback for Node/Vitest environment
  }
  return createMemoryAsyncStorage();
}

let envStorage: AsyncKeyValueStorage = getDefaultAsyncStorage();

export function setEnvStorageAdapter(adapter: AsyncKeyValueStorage): void {
  envStorage = adapter;
}

const DEFAULT_API_BASE_URL = normalizeUrl(
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://provincially-dialytic-stefany.ngrok-free.dev'
);

const LOCAL_API_BASE_URL = normalizeUrl(
  process.env.EXPO_PUBLIC_LOCAL_API_URL || 'http://10.0.2.2:5114'
);

let currentApiBaseUrl = DEFAULT_API_BASE_URL;
const listeners = new Set<(url: string) => void>();

function notifyListeners(url: string): void {
  listeners.forEach((listener) => {
    try {
      listener(url);
    } catch {
      // Ignore listener errors
    }
  });
}

export const APP_CONFIG = {
  get apiBaseUrl(): string {
    return currentApiBaseUrl;
  },
  defaultApiBaseUrl: DEFAULT_API_BASE_URL,
  localApiBaseUrl: LOCAL_API_BASE_URL,
  get signalrChatUrl(): string {
    return `${currentApiBaseUrl}/hubs/chat`;
  },
  defaultPageSize: 20,
  maxSearchPageSize: 50,
  maxUploadImageSizeBytes: 20 * 1024 * 1024,
  maxUploadVideoSizeBytes: 50 * 1024 * 1024,
  debounceTimeMs: 300,
};

export function getApiBaseUrl(): string {
  return currentApiBaseUrl;
}

export function onApiBaseUrlChange(listener: (url: string) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function hydrateApiBaseUrl(): Promise<string> {
  try {
    const saved = await envStorage.getItem(API_BASE_URL_STORAGE_KEY);
    if (saved && saved.trim().length > 0) {
      currentApiBaseUrl = normalizeUrl(saved);
      notifyListeners(currentApiBaseUrl);
    }
  } catch (err) {
    console.warn('Failed to hydrate API_BASE_URL:', err);
  }
  return currentApiBaseUrl;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const normalized = normalizeUrl(url);
  if (!normalized) {
    throw new Error('API_BASE_URL không được để trống');
  }
  currentApiBaseUrl = normalized;
  try {
    await envStorage.setItem(API_BASE_URL_STORAGE_KEY, normalized);
  } catch (err) {
    console.warn('Failed to persist API_BASE_URL:', err);
  }
  notifyListeners(normalized);
  return normalized;
}

export async function useLocalApiPreset(): Promise<string> {
  return setApiBaseUrl(LOCAL_API_BASE_URL);
}

export async function resetApiBaseUrl(): Promise<string> {
  currentApiBaseUrl = DEFAULT_API_BASE_URL;
  try {
    await envStorage.removeItem(API_BASE_URL_STORAGE_KEY);
  } catch (err) {
    console.warn('Failed to reset API_BASE_URL:', err);
  }
  notifyListeners(DEFAULT_API_BASE_URL);
  return DEFAULT_API_BASE_URL;
}
