import { execSync } from 'child_process';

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
 * Filter files by extensions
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
    // Try to get commit message from git
    const output = execSync('git log -1 --pretty=%B 2>/dev/null || echo ""', {
      encoding: 'utf-8',
    });
    return output.trim();
  } catch (error) {
    return '';
  }
}
