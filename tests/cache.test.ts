import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { cacheResult, getCachedResult, isDiffCached, clearCache, hashDiff } from '../guardian/utils/cache.js';

const originalCwd = process.cwd();
let testDir = '';

describe('cache utils', () => {
  beforeEach(() => {
    testDir = mkdtempSync(join(tmpdir(), 'guardian-test-'));
    mkdirSync(join(testDir, '.git'), { recursive: true });
    process.chdir(testDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
  });

  it('hashDiff is stable', () => {
    expect(hashDiff('abc')).toBe(hashDiff('abc'));
    expect(hashDiff('abc')).not.toBe(hashDiff('abcd'));
  });

  it('caches and retrieves results', () => {
    const diff = 'diff --git a b';
    const result = { status: 'PASS' };

    expect(isDiffCached(diff)).toBe(false);
    cacheResult(diff, result);
    expect(isDiffCached(diff)).toBe(true);
    expect(getCachedResult(diff)).toEqual(result);
  });

  it('clearCache removes cache directory', () => {
    const diff = 'diff --git a b';
    cacheResult(diff, { ok: true });

    clearCache();

    expect(existsSync(join(testDir, '.git', 'guardian-cache'))).toBe(false);
  });
});
