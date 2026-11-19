import { APP_CONFIG } from '../config/env';

export const NGROK_HEADERS: Record<string, string> = {
  'ngrok-skip-browser-warning': 'true',
};

export function getApiBaseUrl(): string {
  return APP_CONFIG.apiBaseUrl.replace(/\/+$/, '');
}

/**
 * Checks whether a URL points to an ngrok tunnel that requires the skip-browser-warning header.
 */
export function isNgrokUrl(url?: string | null): boolean {
  if (!url) return false;
  return /\.ngrok(?:-free)?\.(?:dev|io|app)/i.test(url) || url.toLowerCase().includes('ngrok');
}

/**
 * Returns required HTTP headers for loading media (images/video/audio) in React Native.
 */
export function getMediaHeaders(url?: string | null): Record<string, string> {
  if (isNgrokUrl(url)) {
    return { ...NGROK_HEADERS };
  }
  return {};
}

/**
 * Resolves a media URL safely against the configured backend base URL.
 * Never exposes local physical paths (e.g. D:\Projectzola\storage).
 */
export function resolveMediaUrl(path?: string | null, baseUrl?: string): string | null {
  if (!path || typeof path !== 'string') {
    return null;
  }

  const trimmed = path.trim();
  if (!trimmed) {
    return null;
  }

  // Already an absolute web URL, local file URI, or blob/data URI
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('file://')
  ) {
    return trimmed;
  }

  const resolvedBase = (baseUrl ?? getApiBaseUrl()).replace(/\/+$/, '');

  // Sanitize any backslashes from legacy or Windows path artifacts
  const normalized = trimmed.replace(/\\/g, '/');

  // Relative path (e.g. /media/posts/... or media/posts/...)
  if (normalized.startsWith('/')) {
    return `${resolvedBase}${normalized}`;
  }

  return `${resolvedBase}/${normalized}`;
}
