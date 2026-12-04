import { AiProvider, ProviderUsage } from '../provider/ai-provider';
import { WrittenArticle, WrittenArticleSchema } from '../schemas';
import { CategoryInput, VerifiedItem } from '../pipeline-types';
import { withRetry } from '../util/retry';

export interface WritingAgentResult {
  article: WrittenArticle;
  usage: ProviderUsage;
}

/** Produces an original draft from verified evidence and validates the output. */
export class WritingAgent {
  readonly key = 'writing';

  async run(
    item: VerifiedItem,
    category: CategoryInput,
    provider: AiProvider,
  ): Promise<WritingAgentResult> {
    const c = item.candidate;
    const res = await withRetry(
      () =>
        provider.write({
          categoryName: category.name,
          title: c.title,
          summary: c.summary,
          claims: c.claims,
          sources: c.sources,
        }),
      { attempts: 3 },
    );
    const parsed = WrittenArticleSchema.safeParse(res.article);
    if (!parsed.success) {
      throw new Error(`Writing output failed schema validation: ${parsed.error.message}`);
    }
    return { article: parsed.data, usage: res.usage };
  }
}
