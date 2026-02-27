import type { AuditResult } from '../reporter.js';

/**
 * Base interface for all LLM providers
 */
export interface LLMProvider {
  /**
   * Provider name (ollama, anthropic, openai)
   */
  name: string;

  /**
   * Initialize the provider with API key if needed
   */
  initialize(apiKey?: string): Promise<void>;

  /**
   * Send code and rules for audit
   */
  audit(diff: string, rules: string): Promise<AuditResult>;
}

/**
 * Base class with common functionality
 */
export abstract class BaseProvider implements LLMProvider {
  abstract readonly name: string;
  protected initialized = false;

  abstract initialize(apiKey?: string): Promise<void>;
  abstract audit(diff: string, rules: string): Promise<AuditResult>;

  /**
   * Build the system prompt for the LLM
   */
  protected buildSystemPrompt(): string {
    return `You are a Senior Software Architect acting as a strict code auditor.
Your task is to compare the code changes (git diff) against the provided specification rules.

Instructions:
1. If the code violates ANY rule, mark status as FAIL.
2. Provide the EXACT file path and line number for each error.
3. Provide a clear suggestion for how to fix each issue.
4. If the code is excellent and follows all rules, respond with status PASS and empty errors array.

Respond ONLY with valid JSON in this exact format:
{
  "status": "PASS" | "FAIL",
  "errors": [
    {
      "file": "path/to/file.ts",
      "line": 42,
      "rule": "SRP",
      "message": "Function has multiple responsibilities",
      "suggestion": "Split into separate functions for each concern"
    }
  ]
}`;
  }

  /**
   * Build the user prompt with diff and rules
   */
  protected buildUserPrompt(diff: string, rules: string): string {
    return `## Git Diff (staged changes)
\`\`\`diff
${diff}
\`\`\`

## Specification Rules
${rules}

---

Audit this code against the rules above. Respond with JSON only.`;
  }

  /**
   * Parse LLM response to AuditResult
   */
  protected parseResponse(responseText: string, duration: number): AuditResult {
    try {
      // Try to extract JSON from response (sometimes LLMs add markdown)
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : responseText;
      const parsed = JSON.parse(jsonStr);

      return {
        status: parsed.status === 'PASS' ? 'PASS' : 'FAIL',
        errors: Array.isArray(parsed.errors) ? parsed.errors : [],
        duration,
        provider: this.name,
        model: 'unknown',
      };
    } catch (error) {
      // If parsing fails, treat as FAIL with parse error
      return {
        status: 'FAIL',
        errors: [
          {
            file: 'unknown',
            line: 0,
            rule: 'PARSE_ERROR',
            message: 'Could not parse LLM response',
            suggestion: 'Check LLM output format',
          },
        ],
        duration,
        provider: this.name,
        model: 'unknown',
      };
    }
  }
}
