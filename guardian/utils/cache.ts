import { createHash } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'fs';
import { join } from 'path';

/**
 * Cache directory path
 */
const CACHE_DIR = join(process.cwd(), '.git', 'guardian-cache');
const HISTORY_FILE = join(process.cwd(), '.git', 'guardian-history.jsonl');

/**
 * Get cache file path for a diff hash
 */
function getCachePath(hash: string): string {
  return join(CACHE_DIR, `${hash}.json`);
}

/**
 * Ensure cache directory exists
 */
function ensureCacheDir(): void {
  if (!existsSync(CACHE_DIR)) {
    mkdirSync(CACHE_DIR, { recursive: true });
  }
}

/**
 * Log audit to history
 */
export function logToHistory(result: any): void {
  try {
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      ...result
    }) + '\n';
    appendFileSync(HISTORY_FILE, entry);
  } catch (error) {
    // Ignore history logging errors
  }
}

/**
 * Calculate hash of a diff string
 */
export function hashDiff(diff: string): string {
  return createHash('sha256').update(diff).digest('hex').slice(0, 16);
}

/**
 * Check if a diff has been cached
 */
export function isDiffCached(diff: string): boolean {
  const hash = hashDiff(diff);
  const cachePath = getCachePath(hash);
  return existsSync(cachePath);
}

/**
 * Get cached audit result
 */
export function getCachedResult(diff: string): unknown | null {
  const hash = hashDiff(diff);
  const cachePath = getCachePath(hash);
  
  if (!existsSync(cachePath)) {
    return null;
  }
  
  try {
    const content = readFileSync(cachePath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    return null;
  }
}

/**
 * Cache an audit result
 */
export function cacheResult(diff: string, result: unknown): void {
  ensureCacheDir();
  const hash = hashDiff(diff);
  const cachePath = getCachePath(hash);
  
  try {
    writeFileSync(cachePath, JSON.stringify(result, null, 2));
  } catch (error) {
    console.warn('⚠️  Failed to cache result:', error);
  }
}

/**
 * Clear all cached results
 */
export function clearCache(): void {
  if (existsSync(CACHE_DIR)) {
    const { rmSync } = require('fs');
    rmSync(CACHE_DIR, { recursive: true, force: true });
  }
}
