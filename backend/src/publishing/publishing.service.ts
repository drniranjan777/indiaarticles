import { AiProvider } from '../newsroom/provider/ai-provider';
import { TranslationAgent } from './agents/translation.agent';
import { ImageAgent } from './agents/image.agent';
import { SeoService } from './seo.service';
import { DraftForPublish, PublishingRepository } from './repository/publishing.repository';
import { TranslationIssue } from './util/translation-check';

export interface PublishOptions {
  enabledLocales: string[];
  allowMockPublish: boolean;
}

export interface PublishResult {
  articleId: string;
  published: boolean;
  skipped?: boolean;
  reason?: string;
  locales: string[];
  translationIssues?: Array<{ locale: string; issues: TranslationIssue[] }>;
}

/**
 * Publishes an approved draft: final gates → featured image → per-locale
 * translation (EN/HI/TE) with validation → SEO → publish. Idempotent (an
 * already-published article is skipped) and per-locale independent (a locale
 * that fails validation is skipped; the others still publish). Mock content is
 * blocked unless explicitly allowed.
 */
export class PublishingService {
  private readonly translation = new TranslationAgent();
  private readonly image = new ImageAgent();
  private readonly seo = new SeoService();

  constructor(
    private readonly repo: PublishingRepository,
    private readonly provider: AiProvider,
    private readonly options: PublishOptions,
  ) {}

  async publishDraft(draft: DraftForPublish): Promise<PublishResult> {
    const base: PublishResult = { articleId: draft.articleId, published: false, locales: [] };

    if (draft.publishedAt) return { ...base, skipped: true, reason: 'already published' };
    if (!draft.qualityPassed) return { ...base, reason: 'quality gate not passed' };
    if (draft.sources.length === 0) return { ...base, reason: 'no sources' };
    if (draft.isMock && !this.options.allowMockPublish) {
      return { ...base, reason: 'mock content blocked from publishing' };
    }

    // Featured image (non-blocking).
    const img = await this.image.run(
      { headline: draft.en.headline, summary: draft.en.summary },
      this.provider,
    );
    if (img.image) {
      await this.repo.setFeaturedImage(draft.articleId, img.image);
    }

    const publishedLocales: string[] = [];
    const translationIssues: Array<{ locale: string; issues: TranslationIssue[] }> = [];

    for (const locale of this.options.enabledLocales) {
      let content: { headline: string; summary: string; body: string; keyPoints: string[] };

      if (locale === 'en') {
        content = draft.en;
      } else {
        const t = await this.translation.run(draft.en, locale, this.provider);
        if (!t.valid) {
          translationIssues.push({ locale, issues: t.issues });
          continue; // skip this locale; others still publish
        }
        content = {
          headline: t.article.headline,
          summary: t.article.summary,
          body: t.article.body,
          keyPoints: t.article.keyPoints,
        };
      }

      const slug = this.seo.slug(content.headline);
      await this.repo.upsertTranslation(draft.articleId, locale, {
        slug,
        headline: content.headline,
        summary: content.summary,
        body: content.body,
        keyPoints: content.keyPoints,
        seoTitle: this.seo.seoTitle(content.headline),
        seoDescription: this.seo.seoDescription(content.summary),
      });
      publishedLocales.push(locale);
    }

    if (publishedLocales.length === 0) {
      return { ...base, reason: 'no locale passed validation', translationIssues };
    }

    await this.repo.markPublished(draft.articleId, publishedLocales, new Date());
    return {
      articleId: draft.articleId,
      published: true,
      locales: publishedLocales,
      translationIssues: translationIssues.length ? translationIssues : undefined,
    };
  }

  async publishAllApproved(): Promise<PublishResult[]> {
    const drafts = await this.repo.listApprovedDrafts();
    const results: PublishResult[] = [];
    for (const draft of drafts) {
      results.push(await this.publishDraft(draft));
    }
    return results;
  }
}
