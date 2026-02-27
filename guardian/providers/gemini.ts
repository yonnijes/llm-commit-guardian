import { GoogleGenerativeAI } from '@google/generative-ai';
import { BaseProvider } from './base.js';
import type { AuditResult } from '../reporter.js';

/**
 * Google Gemini provider
 */
export class GeminiProvider extends BaseProvider {
  readonly name = 'gemini';
  private client: GoogleGenerativeAI | null = null;
  private model: string = 'gemini-1.5-flash';

  /**
   * Set the model to use
   */
  setModel(model: string): void {
    this.model = model;
  }

  /**
   * Initialize Gemini client with API key
   */
  async initialize(apiKey?: string): Promise<void> {
    const key = apiKey || process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('Gemini API key is required (GEMINI_API_KEY)');
    }
    this.client = new GoogleGenerativeAI(key);
    this.initialized = true;
  }

  /**
   * Audit code using Gemini
   */
  async audit(diff: string, rules: string): Promise<AuditResult> {
    if (!this.client || !this.initialized) {
      throw new Error('Gemini provider not initialized');
    }

    const startTime = Date.now();
    const model = this.client.getGenerativeModel({ 
      model: this.model,
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const prompt = `${this.buildSystemPrompt()}\n\n${this.buildUserPrompt(diff, rules)}`;
    
    const result_gen = await model.generateContent(prompt);
    const response = await result_gen.response;
    const content = response.text();

    const duration = (Date.now() - startTime) / 1000;
    const result = this.parseResponse(content, duration);
    result.model = this.model;

    return result;
  }
}
