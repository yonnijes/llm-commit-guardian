import { execSync } from 'child_process';
import { minimatch } from 'minimatch';

/**
 * Get the git diff of staged files
 */
export function getStagedDiff(): string {
  try {
    const diff = execSync('git diff --cached', {
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });
    return diff;
  } catch (error) {
    throw new Error('Failed to get staged diff. Are you in a git repository?');
  }
}

/**
 * Get list of staged files
 */
export function getStagedFiles(): string[] {
  try {
    const output = execSync('git diff --cached --name-only', {
      encoding: 'utf-8',
    });
    return output
      .split('\n')
      .map((f) => f.trim())
      .filter((f) => f.length > 0);
  } catch (error) {
    throw new Error('Failed to get staged files');
  }
}

/**
 * Filter files by extensions and exclusions
 */
export function filterFiles(files: string[], extensions: string[], excludes: string[] = []): string[] {
  return files.filter((file) => {
    // Check extensions
    const matchesExtension = extensions.some((ext) => file.endsWith(ext));
    if (!matchesExtension) return false;

    // Check excludes
    const isExcluded = excludes.some((pattern) => {
      return minimatch(file, pattern, { dot: true, partial: true }) || file.includes(pattern);
    });

    return !isExcluded;
  });
}

/**
 * Filter files by extensions (legacy)
 */
export function filterFilesByExtensions(files: string[], extensions: string[]): string[] {
  return files.filter((file) => extensions.some((ext) => file.endsWith(ext)));
}

/**
 * Check if there are any staged changes
 */
export function hasStagedChanges(): boolean {
  try {
    const output = execSync('git diff --cached --name-only', {
      encoding: 'utf-8',
    });
    return output.trim().length > 0;
  } catch (error) {
    return false;
  }
}

  /**
   * Get commit message (if available)
   */
export function getCommitMessage(): string {
  try {
    // When running as a pre-commit hook, the message is often in .git/COMMIT_EDITMSG
    const { readFileSync, existsSync } = require('fs');
    const { join } = require('path');
    const msgPath = join(process.cwd(), '.git', 'COMMIT_EDITMSG');
    
    if (existsSync(msgPath)) {
      return readFileSync(msgPath, 'utf-8').trim();
    }

    // Fallback to last commit if not in a hook context
    const output = execSync('git log -1 --pretty=%B 2>/dev/null || echo ""', {
      encoding: 'utf-8',
    });
    return output.trim();
  } catch (error) {
    return '';
  }
}
