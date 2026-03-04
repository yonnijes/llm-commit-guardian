# 🛡️ LLM Commit Guardian

**LLM-powered pre-commit hook for automated code quality auditing**

Guardian intercepts every `git commit`, analyzes your staged changes against your team's specification rules using an LLM, and blocks the commit if violations are found.

---

## 🚀 Quick Start

### 1. Install

```bash
# with npm
npm install -g llm-commit-guardian

# with pnpm
pnpm add -g llm-commit-guardian
```

### 2. Initialize in your repo

```bash
cd your-project
guardian init
```

This creates:
- `.guardian.yaml` - Configuration file
- `specs/` - Directory with rule specifications

### 3. Install the git hook

```bash
# Native hook installer (recommended)
guardian install
```

This writes `.git/hooks/pre-commit` with a robust fallback strategy:
1. Local binary: `./node_modules/.bin/guardian hook`
2. Global binary: `guardian hook`
3. NPM fallback: `npx --yes llm-commit-guardian hook`

### 4. Make a commit

```bash
git add .
git commit -m "feat: add new feature"
```

Guardian will automatically audit your changes!

---

## 📋 Configuration

### .guardian.yaml

```yaml
# LLM provider: ollama (local), anthropic, or openai
provider: ollama

# Model to use
model: llama3.1:8b

# API key (not needed for ollama)
apiKey: your-api-key

# Timeout in seconds
timeout: 15

# Path to specs folder
specsPath: specs

# File extensions to audit
extensions:
  - .ts
  - .tsx
  - .js
  - .jsx
  - .py

# If true, show warnings but don't block commit
warnOnly: false

# Cache audit results for faster re-commits
enableCache: true

# Validate commit message matches the diff
validateCommitMessage: false

# Exclude paths/patterns from auditing
exclude:
  - node_modules/**
  - dist/**
  - package-lock.json
```

---

## 🤖 LLM Providers

### Ollama (Local, Free, Private) 🔒

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull a model
ollama pull llama3.1:8b

# Guardian will auto-detect local Ollama
```

**Pros:** Free, private, no API keys  
**Cons:** Requires local setup, slower than cloud

### Anthropic (Claude)

```yaml
provider: anthropic
model: claude-3-5-haiku-20241022
apiKey: your-anthropic-key
```

**Pros:** Fast, high quality, cheap (Haiku)  
**Cons:** Requires API key, code sent to cloud

### OpenAI (GPT)

```yaml
provider: openai
model: gpt-4o-mini
apiKey: your-openai-key
```

**Pros:** High quality, reliable  
**Cons:** Requires API key, code sent to cloud

### Google Gemini (Cloud) ☁️

```yaml
provider: gemini
model: gemini-1.5-flash
apiKey: your-gemini-key
```

**Pros:** Extremely fast, high context window, great JSON following.  
**Cons:** Requires API key, code sent to cloud

---

## 📜 Specification Files

Place your team's coding standards in the `specs/` folder. Guardian scans this folder **recursively**, so you can organize your rules into subfolders.

### Example: `specs/solid.md`

```markdown
# SOLID Principles

## SRP (Single Responsibility Principle)
- Each function/class should have one reason to change
- Avoid god functions that do multiple things

## OCP (Open/Closed Principle)
- Entities should be open for extension, closed for modification
```

### Example: `specs/clean_code.md`

```markdown
# Clean Code Rules

## Naming
- Use descriptive, meaningful names
- Avoid abbreviations unless widely known

## Functions
- Keep functions small (< 20 lines ideal)
- Functions should do one thing
```

---

## 🖥️ CLI Commands

```bash
# Show current configuration
guardian config

# Manually audit staged changes
guardian check

# Clear audit cache
guardian cache clear

# Install native pre-commit hook
guardian install

# Re-initialize with different provider
guardian init --provider anthropic --model claude-3-5-haiku-20241022
```

---

## 🎯 Example Output

### ✅ Pass

```
 ✓ PASS 
┌─────────────────────────────────────────
│  Code audit passed!
│
│  Provider: ollama
│  Model: llama3.1:8b
│  Duration: 2.34s
└─────────────────────────────────────────
```

### ❌ Fail

```
 ✗ FAIL 
┌─────────────────────────────────────────
│  Code audit failed. Please fix:
└─────────────────────────────────────────

[1] src/userService.ts:42
    Rule: SRP
    ✖ Function has multiple responsibilities
    → Split into separate functions

[2] src/utils.ts:15
    Rule: Clean Code
    ✖ Function is too long (45 lines)
    → Extract helper functions
```

---

## ⚙️ Advanced Usage

### Warn-Only Mode

Show issues without blocking commits (useful for gradual adoption):

```yaml
warnOnly: true
```

### Commit Message Validation

Ensure commit messages match the actual changes:

```yaml
validateCommitMessage: true
```

### Custom Specs Path

```yaml
specsPath: docs/engineering/standards
```

---

## 🧪 Testing

```bash
# npm
npm install
npm test

# pnpm
pnpm install
pnpm test
```

---

## 📦 Development

```bash
# Install dependencies
npm install
# or: pnpm install

# Build
npm run build
# or: pnpm build

# Watch mode (dev)
npm run dev
# or: pnpm dev

# Run tests
npm test
# or: pnpm test

# Type check
npm run typecheck
# or: pnpm typecheck
```

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch
3. Make your changes
4. Run tests: `npm test` (or `pnpm test`)
5. Submit a PR

---

## 📄 License

MIT License - see [LICENSE](LICENSE)

---

## 🙏 Credits

Created by **Yonni Aleman**  
Built with ❤️ using TypeScript, Ollama, Anthropic, OpenAI, and Google Gemini

---

## 🚀 Release (Maintainers)

Publish is done once to **npm**, then users can install with either npm or pnpm.

```bash
# 1) login
npm login

# 2) dry run (optional but recommended)
npm publish --dry-run

# 3) release
npm run release:patch   # or release:minor / release:major
```

If you prefer pnpm commands locally:

```bash
pnpm run release:check
npm version patch
npm publish
git push --follow-tags
```

## 🐛 Issues & Support

- Report bugs: [GitHub Issues](https://github.com/yonnijes/llm-commit-guardian/issues)
- Discussions: [GitHub Discussions](https://github.com/yonnijes/llm-commit-guardian/discussions)
