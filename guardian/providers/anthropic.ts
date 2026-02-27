import Anthropic from '@anthropic-ai/sdk';
import { BaseProvider } from './base.js';
import type { AuditResult } from '../reporter.js';

/**
 * Anthropic (Claude) provider for cloud LLM inference
 */
export class AnthropicProvider extends BaseProvider {
  readonly name = 'anthropic';
  private client: Anthropic | null = null;
  private model: string = 'claude-3-5-haiku-20241022';

  /**
   * Set the model to use
   */
  setModel(model: string): void {
    this.model = model;
  }

  /**
   * Initialize Anthropic client with API key
   */
  async initialize(apiKey?: string): Promise<void> {
    const key = apiKey || process.env.ANTHROPIC_API_KEY;
    if (!key) {
      throw new Error('Anthropic API key is required');
    }
    this.client = new Anthropic({ apiKey: key });
    this.initialized = true;
  }

  /**
   * Audit code using Claude
   */
  async audit(diff: string, rules: string): Promise<AuditResult> {
    if (!this.client || !this.initialized) {
      throw new Error('Anthropic provider not initialized');
    }

    const startTime = Date.now();

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      system: this.buildSystemPrompt(),
      messages: [
        {
          role: 'user',
          content: this.buildUserPrompt(diff, rules),
        },
      ],
    });

    const duration = (Date.now() - startTime) / 1000;
    const content = response.content.find((c) => c.type === 'text')?.text || '';

    const result = this.parseResponse(content, duration);
    result.model = this.model;

    return result;
  }
}
