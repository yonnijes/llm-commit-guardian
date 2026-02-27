import { z } from 'zod';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

/**
 * Schema for the .guardian.yaml configuration file
 */
export const GuardianConfigSchema = z.object({
  /**
   * LLM provider to use
   */
  provider: z.enum(['ollama', 'anthropic', 'openai', 'gemini']).default('ollama'),
  
  /**
   * Model name/identifier
   */
  model: z.string().default('llama3.1:8b'),
  
  /**
   * API key for cloud providers (optional for ollama)
   */
  apiKey: z.string().optional(),
  
  /**
   * Timeout in seconds for LLM requests
   */
  timeout: z.number().default(15),
  
  /**
   * Path to specs folder (relative to repo root)
   */
  specsPath: z.string().default('specs'),
  
  /**
   * File extensions to audit
   */
  extensions: z.array(z.string()).default(['.ts', '.tsx', '.js', '.jsx', '.py']),
  
  /**
   * If true, show warnings but don't block commit
   */
  warnOnly: z.boolean().default(false),
  
  /**
   * If true, cache diff hashes to skip re-auditing
   */
  enableCache: z.boolean().default(true),
  
  /**
   * If true, also validate commit message
   */
  validateCommitMessage: z.boolean().default(false),

  /**
   * Paths or patterns to exclude from audit
   */
  exclude: z.array(z.string()).default([]),
});

export type GuardianConfig = z.infer<typeof GuardianConfigSchema>;

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG: GuardianConfig = {
  provider: 'ollama',
  model: 'llama3.1:8b',
  timeout: 15,
  specsPath: 'specs',
  extensions: ['.ts', '.tsx', '.js', '.jsx', '.py'],
  warnOnly: false,
  enableCache: true,
  validateCommitMessage: false,
};

/**
 * Load configuration from .guardian.yaml file
 * Falls back to defaults if file doesn't exist
 */
export function loadConfig(configPath?: string): GuardianConfig {
  const pathsToTry = [
    configPath,
    '.guardian.yaml',
    '.guardian.yml',
    join(process.cwd(), '.guardian.yaml'),
    join(process.cwd(), '.guardian.yml'),
  ].filter(Boolean) as string[];

  for (const path of pathsToTry) {
    if (existsSync(path)) {
      try {
        // Simple YAML parsing (in production, use js-yaml)
        const content = readFileSync(path, 'utf-8');
        const parsed = parseSimpleYaml(content);
        return GuardianConfigSchema.parse({ ...DEFAULT_CONFIG, ...parsed });
      } catch (error) {
        console.warn(`⚠️  Warning: Could not parse config file ${path}:`, error);
      }
    }
  }

  console.log('ℹ️  No config file found, using defaults');
  return DEFAULT_CONFIG;
}

/**
 * Simple YAML parser for basic key-value pairs
 * (In production, replace with js-yaml)
 */
function parseSimpleYaml(content: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    
    // Handle list items starting with -
    if (trimmed.startsWith('-')) {
      // Find the last key added and assume it's an array
      const keys = Object.keys(result);
      const lastKey = keys[keys.length - 1];
      if (lastKey) {
        if (!Array.isArray(result[lastKey])) {
          result[lastKey] = [];
        }
        (result[lastKey] as any[]).push(trimmed.replace(/^-/, '').trim().replace(/['"]/g, ''));
      }
      continue;
    }

    const [key, ...valueParts] = trimmed.split(':');
    if (!key || valueParts.length === 0) continue;
    
    const value = valueParts.join(':').trim();

    // Handle inline arrays
    if (value.startsWith('[') && value.endsWith(']')) {
      result[key] = value
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/['"]/g, ''));
    }
    // Handle booleans
    else if (value === 'true') {
      result[key] = true;
    } else if (value === 'false') {
      result[key] = false;
    }
    // Handle numbers
    else if (/^\d+$/.test(value)) {
      result[key] = parseInt(value, 10);
    }
    // Handle strings
    else {
      result[key] = value.replace(/['"]/g, '');
    }
  }
  
  return result;
}
