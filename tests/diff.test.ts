import { describe, it, expect } from 'vitest';
import { filterFiles } from '../guardian/utils/diff.js';

describe('filterFiles', () => {
  it('keeps only matching extensions', () => {
    const files = ['src/a.ts', 'src/b.js', 'README.md'];
    const result = filterFiles(files, ['.ts', '.tsx']);
    expect(result).toEqual(['src/a.ts']);
  });

  it('applies exclude patterns', () => {
    const files = ['src/a.ts', 'dist/out.ts', 'node_modules/lib/index.ts'];
    const result = filterFiles(files, ['.ts'], ['dist/**', 'node_modules/**']);
    expect(result).toEqual(['src/a.ts']);
  });
});
