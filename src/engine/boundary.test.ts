import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Structural invariant: the engine stays pure TypeScript — no React, no
 * browser globals. It must run identically in Node tests and the browser.
 * If this test fails, someone coupled the engine to the UI; move that code out.
 */
const dir = fileURLToPath(new URL('.', import.meta.url));

describe('engine boundary', () => {
  const files = readdirSync(dir).filter(
    (f) => f.endsWith('.ts') && !f.endsWith('.test.ts'),
  );

  it('has engine files to check', () => {
    expect(files.length).toBeGreaterThanOrEqual(3);
  });

  for (const f of ['engine.ts', 'types.ts', 'persistence.ts']) {
    it(`${f} imports no React and touches no browser globals`, () => {
      const src = readFileSync(join(dir, f), 'utf8');
      expect(src).not.toMatch(/from\s+['"]react/);
      expect(src).not.toMatch(/\b(window|document|localStorage)\b/);
    });
  }
});
