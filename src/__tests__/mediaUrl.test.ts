import { describe, it, expect } from 'vitest';
import {
  getApiBaseUrl,
  getMediaHeaders,
  isNgrokUrl,
  NGROK_HEADERS,
  resolveMediaUrl,
} from '../utils/mediaUrl';

describe('resolveMediaUrl & ngrok headers', () => {
  const apiBaseUrl = getApiBaseUrl();

  it('returns null for null, undefined, or empty strings', () => {
    expect(resolveMediaUrl(null)).toBeNull();
    expect(resolveMediaUrl(undefined)).toBeNull();
    expect(resolveMediaUrl('')).toBeNull();
    expect(resolveMediaUrl('   ')).toBeNull();
  });

  it('preserves absolute URLs, file:// URIs, and special protocols', () => {
    expect(resolveMediaUrl('https://example.com/photo.jpg')).toBe('https://example.com/photo.jpg');
    expect(resolveMediaUrl('http://localhost:5114/media/avatar.webp')).toBe(
      'http://localhost:5114/media/avatar.webp'
    );
    expect(resolveMediaUrl('blob:http://localhost:5173/uuid')).toBe('blob:http://localhost:5173/uuid');
    expect(resolveMediaUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    );
    expect(resolveMediaUrl('file:///data/user/0/com.projectzola.mobile/cache/photo.jpg')).toBe(
      'file:///data/user/0/com.projectzola.mobile/cache/photo.jpg'
    );
  });

  it('prepends apiBaseUrl to relative paths with leading slash', () => {
    const result = resolveMediaUrl('/media/posts/sample.webp');
    expect(result).toBe(`${apiBaseUrl}/media/posts/sample.webp`);
  });

  it('prepends apiBaseUrl to relative paths without leading slash', () => {
    const result = resolveMediaUrl('media/posts/sample.webp');
    expect(result).toBe(`${apiBaseUrl}/media/posts/sample.webp`);
  });

  it('sanitizes Windows backslashes into forward slashes', () => {
    const result = resolveMediaUrl('media\\videos\\short.mp4');
    expect(result).toBe(`${apiBaseUrl}/media/videos/short.mp4`);
  });

  it('detects ngrok URLs and returns ngrok-skip-browser-warning header', () => {
    expect(isNgrokUrl('https://provincially-dialytic-stefany.ngrok-free.dev/media/a.jpg')).toBe(true);
    expect(isNgrokUrl('https://example.com/a.jpg')).toBe(false);
    expect(getMediaHeaders('https://provincially-dialytic-stefany.ngrok-free.dev/media/a.jpg')).toEqual(
      NGROK_HEADERS
    );
    expect(getMediaHeaders('https://example.com/a.jpg')).toEqual({});
  });
});
