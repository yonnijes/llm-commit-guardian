import { OllamaProvider } from './ollama.js';
import { AnthropicProvider } from './anthropic.js';
import { OpenAIProvider } from './openai.js';
import type { LLMProvider } from './base.js';
import type { GuardianConfig } from '../config.js';

/**
 * Factory function to create the appropriate LLM provider
 */
export async function createProvider(config: GuardianConfig): Promise<LLMProvider> {
  switch (config.provider) {
    case 'ollama': {
      const provider = new OllamaProvider();
      provider.setModel(config.model);
      return provider;
    }
    case 'anthropic': {
      const provider = new AnthropicProvider();
      provider.setModel(config.model);
      return provider;
    }
    case 'openai': {
      const provider = new OpenAIProvider();
      provider.setModel(config.model);
      return provider;
    }
    case 'gemini': {
      const { GeminiProvider } = await import('./gemini.js');
      const provider = new GeminiProvider();
      provider.setModel(config.model);
      return provider;
    }
    default:
      throw new Error(`Unknown provider: ${config.provider}`);
  }
}

export { BaseProvider } from './base.js';
export { OllamaProvider } from './ollama.js';
export { AnthropicProvider } from './anthropic.js';
export { OpenAIProvider } from './openai.js';
export type { LLMProvider } from './base.js';
