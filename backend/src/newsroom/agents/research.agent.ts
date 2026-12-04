import { AiProvider, ProviderUsage } from '../provider/ai-provider';
import { ResearchCandidate, ResearchResultSchema } from '../schemas';
import { CategoryInput } from '../pipeline-types';
import { withRetry } from '../util/retry';

export interface ResearchAgentResult {
  candidates: ResearchCandidate[];
  usage: ProviderUsage;
}

/**
 * Discovers candidate stories via the provider's web-search grounding and
 * validates the output against the research schema before anything downstream
 * can touch it.
 */
export class ResearchAgent {
  readonly key = 'research';

  async run(category: CategoryInput, provider: AiProvider): Promise<ResearchAgentResult> {
    const res = await withRetry(
      () => provider.research({ categorySlug: category.slug, categoryName: category.name }),
      { attempts: 3 },
    );
    const parsed = ResearchResultSchema.safeParse(res.candidates);
    if (!parsed.success) {
      throw new Error(`Research output failed schema validation: ${parsed.error.message}`);
    }
    return { candidates: parsed.data, usage: res.usage };
  }
}
