import { AiProvider, ProviderUsage } from '../../newsroom/provider/ai-provider';
import { WrittenArticle, WrittenArticleSchema } from '../../newsroom/schemas';
import { withRetry } from '../../newsroom/util/retry';
import { checkTranslation, TranslationIssue } from '../util/translation-check';

export interface TranslationSource {
  headline: string;
  summary: string;
  body: string;
  keyPoints: string[];
}

export interface TranslationResult {
  locale: string;
  article: WrittenArticle;
  usage: ProviderUsage;
  valid: boolean;
  issues: TranslationIssue[];
}

/**
 * Translates an approved article into a target locale and validates that
 * numbers and quotations were preserved. An invalid translation is reported
 * (and skipped by the publisher) rather than published.
 */
export class TranslationAgent {
  readonly key = 'translation';

  async run(
    source: TranslationSource,
    locale: string,
    provider: AiProvider,
  ): Promise<TranslationResult> {
    const res = await withRetry(
      () =>
        provider.translate({
          targetLocale: locale,
          headline: source.headline,
          summary: source.summary,
          body: source.body,
          keyPoints: source.keyPoints,
        }),
      { attempts: 3 },
    );
    const parsed = WrittenArticleSchema.safeParse(res.article);
    if (!parsed.success) {
      throw new Error(`Translation output failed schema validation: ${parsed.error.message}`);
    }
    const check = checkTranslation(source, parsed.data);
    return {
      locale,
      article: parsed.data,
      usage: res.usage,
      valid: check.valid,
      issues: check.issues,
    };
  }
}
