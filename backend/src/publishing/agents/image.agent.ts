import { AiProvider, GeneratedImage, ProviderUsage, ZERO_USAGE } from '../../newsroom/provider/ai-provider';
import { withRetry } from '../../newsroom/util/retry';

export interface ImageAgentResult {
  image: GeneratedImage | null;
  usage: ProviderUsage;
}

/**
 * Produces (or selects) a permitted featured image with alt text and licence
 * metadata. Image generation is non-blocking: a failure returns null so
 * publishing can still proceed.
 */
export class ImageAgent {
  readonly key = 'image';

  async run(
    input: { headline: string; summary?: string },
    provider: AiProvider,
  ): Promise<ImageAgentResult> {
    try {
      const res = await withRetry(() => provider.generateImage(input), { attempts: 2 });
      return { image: res.image, usage: res.usage };
    } catch {
      return { image: null, usage: ZERO_USAGE };
    }
  }
}
