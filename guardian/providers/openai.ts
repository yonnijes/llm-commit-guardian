import OpenAI from 'openai';
import { BaseProvider } from './base.js';
import type { AuditResult } from '../reporter.js';

/**
 * OpenAI provider for cloud LLM inference
 */
export class OpenAIProvider extends BaseProvider {
  readonly name = 'openai';
  private client: OpenAI | null = null;
  private model: string = 'gpt-4o-mini';

  /**
   * Set the model to use
   */
  setModel(model: string): void {
    this.model = model;
  }

  /**
   * Initialize OpenAI client with API key
   */
  async initialize(apiKey?: string): Promise<void> {
    const key = apiKey || process.env.OPENAI_API_KEY;
    if (!key) {
      throw new Error('OpenAI API key is required');
    }
    this.client = new OpenAI({ apiKey: key });
    this.initialized = true;
  }

  /**
   * Audit code using OpenAI
   */
  async audit(diff: string, rules: string): Promise<AuditResult> {
    if (!this.client || !this.initialized) {
      throw new Error('OpenAI provider not initialized');
    }

    const startTime = Date.now();

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        {
          role: 'system',
          content: this.buildSystemPrompt(),
        },
        {
          role: 'user',
          content: this.buildUserPrompt(diff, rules),
        },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    });

    const duration = (Date.now() - startTime) / 1000;
    const content = response.choices[0]?.message?.content || '';

    const result = this.parseResponse(content, duration);
    result.model = this.model;

    return result;
  }
}
