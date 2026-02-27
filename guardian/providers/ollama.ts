import { Ollama } from 'ollama';
import { BaseProvider } from './base.js';
import type { AuditResult } from '../reporter.js';

/**
 * Ollama provider for local LLM inference
 */
export class OllamaProvider extends BaseProvider {
  readonly name = 'ollama';
  private client: Ollama | null = null;
  private model: string = 'llama3.1:8b';

  /**
   * Set the model to use
   */
  setModel(model: string): void {
    this.model = model;
  }

  /**
   * Initialize Ollama client
   */
  async initialize(_apiKey?: string): Promise<void> {
    this.client = new Ollama({
      host: process.env.OLLAMA_HOST || 'http://localhost:11434',
    });
    this.initialized = true;
  }

  /**
   * Audit code using Ollama
   */
  async audit(diff: string, rules: string): Promise<AuditResult> {
    if (!this.client || !this.initialized) {
      throw new Error('Ollama provider not initialized');
    }

    const startTime = Date.now();

    const response = await this.client.chat({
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
      format: 'json',
      options: {
        temperature: 0.1, // Low temperature for consistent audits
      },
    });

    const duration = (Date.now() - startTime) / 1000;

    const result = this.parseResponse(response.message.content, duration);
    result.model = this.model;

    return result;
  }
}
