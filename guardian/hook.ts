#!/usr/bin/env node
import { loadConfig } from './config.js';
import { createProvider } from './providers/index.js';
import { reporter, type AuditResult } from './reporter.js';
import {
  getStagedDiff,
  getStagedFiles,
  filterFilesByExtensions,
  hasStagedChanges,
} from './utils/diff.js';
import { isDiffCached, getCachedResult, cacheResult } from './utils/cache.js';
import { readFileSync, existsSync, join } from 'fs';

/**
 * Main hook execution
 */
async function runHook(): Promise<void> {
  const startTime = Date.now();

  // Check if there are staged changes
  if (!hasStagedChanges()) {
    reporter.reportInfo('No staged changes to audit');
    process.exit(0);
  }

  // Load configuration
  const config = loadConfig();

  // Start audit spinner
  reporter.startSpinner(`Auditing code with ${config.provider}/${config.model}...`);

  try {
    // Get staged files and filter by extensions
    const allFiles = getStagedFiles();
    const relevantFiles = filterFilesByExtensions(allFiles, config.extensions);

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
      handleResult(cachedResult, config.warnOnly);
      return;
    }

    // Load all spec files
    const specsPath = join(process.cwd(), config.specsPath);
    const rules = loadAllSpecs(specsPath);

    if (!rules.trim()) {
      reporter.reportError('No specification files found in ' + config.specsPath);
      process.exit(1);
    }

    // Create provider and run audit
    const provider = createProvider(config);
    await provider.initialize(config.apiKey);

    const result = await provider.audit(diff, rules);

    // Cache result if enabled
    if (config.enableCache) {
      cacheResult(diff, result);
    }

    // Handle result
    handleResult(result, config.warnOnly);

  } catch (error) {
    reporter.failSpinner('Audit failed');
    reporter.reportError('Audit error:', error);
    process.exit(1);
  }
}

/**
 * Load all spec files from the specs directory
 */
function loadAllSpecs(specsPath: string): string {
  const specs: string[] = [];

  try {
    const files = readFileSync(specsPath, { encoding: 'utf-8' });
    // This is a simplified version - in production, use fs.readdir
  } catch (error) {
    // Try individual spec files
    const commonSpecs = ['solid.md', 'clean_code.md', 'typescript.md'];
    
    for (const spec of commonSpecs) {
      const specPath = join(specsPath, spec);
      if (existsSync(specPath)) {
        try {
          const content = readFileSync(specPath, 'utf-8');
          specs.push(`## ${spec}\n\n${content}\n`);
        } catch (error) {
          // Skip if can't read
        }
      }
    }
  }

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
