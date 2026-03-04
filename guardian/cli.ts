#!/usr/bin/env node
import { Command } from 'commander';
import { version } from '../package.json';
import { reporter } from './reporter.js';
import { loadConfig } from './config.js';
import { clearCache } from './utils/cache.js';
import { writeFileSync, mkdirSync, existsSync, chmodSync } from 'fs';
import { join } from 'path';

const program = new Command();

program
  .name('guardian')
  .description('LLM-powered pre-commit code auditor')
  .version(version);

/**
 * init command - Set up guardian in current repo
 */
program
  .command('init')
  .description('Initialize LLM Commit Guardian in this repository')
  .option('-p, --provider <provider>', 'LLM provider (ollama, anthropic, openai)', 'ollama')
  .option('-m, --model <model>', 'Model name', 'llama3.1:8b')
  .action((options) => {
    console.log('🛡️  Initializing LLM Commit Guardian...\n');
    
    // Create config file
    const configContent = `# LLM Commit Guardian Configuration
# See README.md for all options

provider: ${options.provider}
model: ${options.model}
timeout: 15
specsPath: specs
extensions:
  - .ts
  - .tsx
  - .js
  - .jsx
  - .py
warnOnly: false
enableCache: true
validateCommitMessage: false
exclude:
  - node_modules
  - dist
  - package-lock.json
`;

    try {
      writeFileSync('.guardian.yaml', configContent);
      console.log('✓ Created .guardian.yaml');
    } catch (error) {
      console.error('✗ Failed to create .guardian.yaml:', error);
      process.exit(1);
    }

    // Create specs directory with sample files
    try {
      mkdirSync('specs', { recursive: true });
      
      // SOLID spec
      writeFileSync('specs/solid.md', `# SOLID Principles

## SRP (Single Responsibility Principle)
- Each function/class should have one reason to change
- Avoid god functions that do multiple things

## OCP (Open/Closed Principle)
- Entities should be open for extension, closed for modification

## LSP (Liskov Substitution Principle)
- Subtypes must be substitutable for their base types

## ISP (Interface Segregation Principle)
- Prefer small, specific interfaces over large, general ones

## DIP (Dependency Inversion Principle)
- Depend on abstractions, not concretions
`);
      console.log('✓ Created specs/solid.md');

      // Clean Code spec
      writeFileSync('specs/clean_code.md', `# Clean Code Rules

## Naming
- Use descriptive, meaningful names
- Avoid abbreviations unless widely known
- Functions should be verbs, classes should be nouns

## Functions
- Keep functions small (< 20 lines ideal)
- Functions should do one thing
- Minimize function arguments (0-2 is ideal)

## Comments
- Code should be self-documenting
- Only comment WHY, not WHAT
- Remove commented-out code

## Formatting
- Consistent indentation
- Empty lines for logical separation
- Max line length: 100 characters
`);
      console.log('✓ Created specs/clean_code.md');

    } catch (error) {
      console.error('✗ Failed to create specs:', error);
      process.exit(1);
    }

    console.log('\n✅ Guardian initialized!');
    console.log('\nNext steps:');
    console.log('1. Review/edit .guardian.yaml configuration');
    console.log('2. Edit specs/*.md files with your team\'s rules');
    console.log('3. Run: pre-commit install');
    console.log('4. Make a commit to test!\n');
  });

/**
 * check command - Manually run audit
 */
program
  .command('check')
  .description('Manually audit staged changes')
  .option('--warn-only', 'Show warnings but don\'t block', false)
  .action(async () => {
    console.log('🔍 Running manual audit...\n');
    const { runHook } = await import('./hook.js');
    await runHook();
  });

/**
 * hook command - Run as pre-commit hook (called by pre-commit framework)
 */
program
  .command('hook')
  .description('Run as pre-commit hook (internal use)')
  .action(() => {
    // Import and run the hook
    import('./hook.js').then(({ runHook }) => {
      runHook();
    }).catch((error) => {
      reporter.reportError('Hook error:', error);
      process.exit(1);
    });
  });

/**
 * cache command - Manage cache
 */
program
  .command('cache <action>')
  .description('Manage audit cache (clear)')
  .action((action) => {
    if (action === 'clear') {
      clearCache();
      console.log('✓ Cache cleared');
    } else {
      console.error('Unknown cache action:', action);
      process.exit(1);
    }
  });

/**
 * install command - Install git hook
 */
program
  .command('install')
  .description('Install guardian as a native git pre-commit hook')
  .action(() => {
    try {
      const hooksDir = join(process.cwd(), '.git', 'hooks');
      if (!existsSync(hooksDir)) {
        console.error('✗ Not a git repository (no .git/hooks directory)');
        process.exit(1);
      }

      const hookPath = join(hooksDir, 'pre-commit');
      const hookScript = `#!/bin/sh
# LLM Commit Guardian Hook
set -e

if [ -x ./node_modules/.bin/guardian ]; then
  ./node_modules/.bin/guardian hook
elif command -v guardian >/dev/null 2>&1; then
  guardian hook
else
  npx --yes llm-commit-guardian hook
fi
`;

      writeFileSync(hookPath, hookScript);
      chmodSync(hookPath, '0755');
      
      console.log('✅ Guardian installed as pre-commit hook in .git/hooks/pre-commit');
    } catch (error) {
      console.error('✗ Failed to install hook:', error);
      process.exit(1);
    }
  });

/**
 * config command - Show current config
 */
program
  .command('config')
  .description('Show current configuration')
  .action(() => {
    const config = loadConfig();
    console.log('\n📋 Current Configuration:\n');
    console.log(JSON.stringify(config, null, 2));
    console.log();
  });

program.parse();
