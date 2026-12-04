import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from './ai-provider';
import { MockAiProvider } from './mock-ai.provider';
import { OpenAiAiProvider } from './openai-ai.provider';

/**
 * Chooses the AI provider from configuration. Falls back to the clearly-labelled
 * mock when no API key is set, so local dev and CI run without credentials.
 */
export function createAiProvider(config: ConfigService): AiProvider {
  const logger = new Logger('AiProvider');
  const provider = config.get<string>('ai.provider') ?? 'openai';
  const apiKey = config.get<string>('ai.apiKey');

  if (!apiKey) {
    logger.warn(
      'No AI_API_KEY configured — using the MOCK provider. Mock content is for local dev only and is never auto-published.',
    );
    return new MockAiProvider();
  }

  switch (provider) {
    case 'openai':
      return new OpenAiAiProvider({
        apiKey,
        researchModel: config.get<string>('ai.researchModel') || 'gpt-4o',
        writingModel: config.get<string>('ai.writingModel') || 'gpt-4o',
        costPer1kInput: config.get<number>('ai.costPer1kInput') ?? 0,
        costPer1kOutput: config.get<number>('ai.costPer1kOutput') ?? 0,
      });
    default:
      logger.warn(`Unknown AI provider "${provider}" — falling back to mock.`);
      return new MockAiProvider();
  }
}
