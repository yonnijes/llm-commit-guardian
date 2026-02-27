#!/usr/bin/env node
import { loadConfig } from './config.js';
import { createProvider } from './providers/index.js';
import { reporter, type AuditResult } from './reporter.js';
import {
  getStagedDiff,
  getStagedFiles,
  filterFiles,
  hasStagedChanges,
  getCommitMessage,
} from './utils/diff.js';
import { isDiffCached, getCachedResult, cacheResult, logToHistory } from './utils/cache.js';
import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

/**
 * Main hook execution
 */
export async function runHook(): Promise<void> {
  // Check if there are staged changes
  if (!hasStagedChanges()) {
    reporter.reportInfo('No staged changes to audit');
    process.exit(0);
  }

  // Load configuration
  const config = loadConfig();

  // Load all spec files
  const specsPath = join(process.cwd(), config.specsPath);
  const rules = loadAllSpecs(specsPath);

  if (!rules.trim()) {
    reporter.reportError('No specification files found in ' + config.specsPath);
    process.exit(1);
  }

  // Start audit spinner
  reporter.startSpinner(`Auditing code with ${config.provider}/${config.model}...`);

  try {
    // Get staged files and filter by extensions and excludes
    const allFiles = getStagedFiles();
    const relevantFiles = filterFiles(allFiles, config.extensions, config.exclude);

    if (relevantFiles.length === 0) {
      reporter.stopSpinner('No relevant files to audit');
      process.exit(0);
    }

    // Get the full diff
    const diff = getStagedDiff();

    if (!diff.trim()) {
      reporter.stopSpinner('No diff content to audit');
      process.exit(0);
    }

    // Check cache
    if (config.enableCache && isDiffCached(diff)) {
      reporter.reportInfo('Using cached audit result');
      const cachedResult = getCachedResult(diff) as AuditResult;
      logToHistory({ ...cachedResult, cached: true });
      handleResult(cachedResult, config.warnOnly);
      return;
    }

    // Create provider and run audit
    const provider = await createProvider(config);
    await provider.initialize(config.apiKey);

    const result = await provider.audit(diff, rules);

    // Commit Message Validation
    if (config.validateCommitMessage) {
      const commitMsg = getCommitMessage();
      if (commitMsg) {
        reporter.reportInfo('Validating commit message...');
        const msgResult = await provider.audit(
          `COMMIT_MESSAGE: ${commitMsg}\n\nDIFF_SUMMARY:\n${diff.slice(0, 2000)}`,
          "Rule: The commit message must accurately describe the changes in the diff. Use Conventional Commits format."
        );
        if (msgResult.status === 'FAIL') {
          // Merge errors
          result.status = 'FAIL';
          result.errors.push(...msgResult.errors.map(e => ({ ...e, rule: 'COMMIT_MSG' })));
        }
      }
    }

    // Cache result if enabled
    if (config.enableCache) {
      cacheResult(diff, result);
    }

    // Log to history
    logToHistory(result);

    // Handle result
    handleResult(result, config.warnOnly);

  } catch (error) {
    reporter.failSpinner('Audit failed');
    reporter.reportError('Audit error:', error);
    process.exit(1);
  }
}

/**
 * Load all spec files from the specs directory recursively
 */
function loadAllSpecs(specsPath: string): string {
  const specs: string[] = [];

  if (!existsSync(specsPath)) {
    return '';
  }

  function walk(dir: string) {
    const files = readdirSync(dir);
    for (const file of files) {
      const fullPath = join(dir, file);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (file.endsWith('.md')) {
        try {
          const content = readFileSync(fullPath, 'utf-8');
          const relativeName = fullPath.replace(specsPath, '').replace(/^[\\\/]/, '');
          specs.push(`## Spec: ${relativeName}\n\n${content}\n`);
        } catch (error) {
          console.warn(`⚠️  Could not read spec file: ${fullPath}`);
        }
      }
    }
  }

  walk(specsPath);
  return specs.join('\n');
}

/**
 * Handle audit result and exit appropriately
 */
function handleResult(result: AuditResult, warnOnly: boolean): void {
  if (result.status === 'PASS') {
    reporter.stopSpinner('Audit passed');
    reporter.reportPass(result);
    process.exit(0);
  } else {
    if (warnOnly) {
      reporter.stopSpinner('Audit completed with warnings');
      reporter.reportWarning(result);
      process.exit(0); // Allow commit in warn-only mode
    } else {
      reporter.failSpinner('Audit failed');
      reporter.reportFail(result);
      process.exit(1); // Block commit
    }
  }
}

// Run the hook
runHook().catch((error) => {
  reporter.reportError('Unexpected error:', error);
  process.exit(1);
});
