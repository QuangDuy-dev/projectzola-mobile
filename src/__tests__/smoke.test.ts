import { describe, expect, it } from 'vitest';

describe('mobile-app scaffold smoke test', () => {
  it('verifies test runner and TypeScript environment', () => {
    const appName: string = 'Zola';
    expect(appName).toBe('Zola');
  });
});
