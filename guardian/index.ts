/**
 * LLM Commit Guardian
 * 
 * LLM-powered pre-commit hook for automated code quality auditing
 */

export { loadConfig, DEFAULT_CONFIG, type GuardianConfig } from './config.js';
export { createProvider } from './providers/index.js';
export { reporter, type AuditResult, type AuditError } from './reporter.js';
export {
  getStagedDiff,
  getStagedFiles,
  filterFilesByExtensions,
  hasStagedChanges,
  getCommitMessage,
} from './utils/diff.js';
export {
  hashDiff,
  isDiffCached,
  getCachedResult,
  cacheResult,
  clearCache,
} from './utils/cache.js';
