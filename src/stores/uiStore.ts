import { create } from 'zustand';
import type { AsyncKeyValueStorage } from '../config/env';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'zola_ui_theme';

function createMemoryStorage(): AsyncKeyValueStorage {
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
  return createMemoryStorage();
}

let uiStorage: AsyncKeyValueStorage = getDefaultAsyncStorage();

export function setUiStorageAdapter(adapter: AsyncKeyValueStorage): void {
  uiStorage = adapter;
}

interface UiState {
  theme: ThemeMode;
  isHydrated: boolean;
  sidebarOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  hydrateTheme: () => Promise<ThemeMode>;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  theme: 'light',
  isHydrated: false,
  sidebarOpen: false,

  setTheme: (theme: ThemeMode) => {
    set({ theme, isHydrated: true });
    void uiStorage.setItem(THEME_STORAGE_KEY, theme).catch((err) => {
      console.warn('Failed to persist theme:', err);
    });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },

  hydrateTheme: async () => {
    try {
      const saved = await uiStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        set({ theme: saved, isHydrated: true });
        return saved;
      }
    } catch (err) {
      console.warn('Failed to hydrate theme:', err);
    }
    set({ isHydrated: true });
    return get().theme;
  },

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
}));
