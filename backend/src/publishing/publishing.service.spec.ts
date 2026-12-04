import { PublishingService } from './publishing.service';
import { DraftForPublish, PublishingRepository, TranslationData } from './repository/publishing.repository';
import { MockAiProvider } from '../newsroom/provider/mock-ai.provider';
import { GeneratedImage, TranslateInput, TranslateResponse } from '../newsroom/provider/ai-provider';

class FakeRepo extends PublishingRepository {
  translations: Array<{ locale: string; data: TranslationData }> = [];
  image: GeneratedImage | null = null;
  publishedLocales: string[] | null = null;

  async listApprovedDrafts(): Promise<DraftForPublish[]> {
    return [];
  }
  async upsertTranslation(_articleId: string, locale: string, data: TranslationData): Promise<void> {
    this.translations.push({ locale, data });
  }
  async setFeaturedImage(_articleId: string, image: GeneratedImage): Promise<void> {
    this.image = image;
  }
  async markPublished(_articleId: string, locales: string[]): Promise<void> {
    this.publishedLocales = locales;
  }
}

function draft(overrides: Partial<DraftForPublish> = {}): DraftForPublish {
  return {
    articleId: 'a1',
    categoryId: 'c1',
    isMock: false,
    qualityPassed: true,
    publishedAt: null,
    en: {
      headline: 'Cabinet approves 500 crore rural fund',
      summary: 'The cabinet cleared 500 crore for rural roads.',
      body: 'The cabinet approved 500 crore for the rural road programme with further details.',
      keyPoints: ['500 crore approved'],
    },
    sources: [{ url: 'https://pib.gov.in/x' }],
    ...overrides,
  };
}

const LOCALES = ['en', 'hi', 'te'];

describe('PublishingService', () => {
  it('publishes an approved draft into all enabled locales', async () => {
    const repo = new FakeRepo();
    const service = new PublishingService(repo, new MockAiProvider(), {
      enabledLocales: LOCALES,
      allowMockPublish: false,
    });

    const result = await service.publishDraft(draft());
    expect(result.published).toBe(true);
    expect(result.locales).toEqual(['en', 'hi', 'te']);
    expect(repo.publishedLocales).toEqual(['en', 'hi', 'te']);
    expect(repo.image).not.toBeNull();
  });

  it('blocks mock content unless explicitly allowed', async () => {
    const repo = new FakeRepo();
    const service = new PublishingService(repo, new MockAiProvider(), {
      enabledLocales: LOCALES,
      allowMockPublish: false,
    });
    const result = await service.publishDraft(draft({ isMock: true }));
    expect(result.published).toBe(false);
    expect(result.reason).toMatch(/mock/i);
    expect(repo.publishedLocales).toBeNull();
  });

  it('skips an already-published article (idempotent)', async () => {
    const repo = new FakeRepo();
    const service = new PublishingService(repo, new MockAiProvider(), {
      enabledLocales: LOCALES,
      allowMockPublish: false,
    });
    const result = await service.publishDraft(draft({ publishedAt: new Date() }));
    expect(result.published).toBe(false);
    expect(result.skipped).toBe(true);
  });

  it('refuses a draft that failed quality control', async () => {
    const repo = new FakeRepo();
    const service = new PublishingService(repo, new MockAiProvider(), {
      enabledLocales: LOCALES,
      allowMockPublish: false,
    });
    const result = await service.publishDraft(draft({ qualityPassed: false }));
    expect(result.published).toBe(false);
    expect(result.reason).toMatch(/quality/i);
  });

  it('skips a locale whose translation drops a number, publishing the rest', async () => {
    // Provider that corrupts the number for Telugu only.
    class BadTeProvider extends MockAiProvider {
      async translate(input: TranslateInput): Promise<TranslateResponse> {
        const base = await super.translate(input);
        if (input.targetLocale === 'te') {
          const fix = (s: string) => s.replace(/500/g, '999');
          base.article.headline = fix(base.article.headline);
          base.article.summary = fix(base.article.summary);
          base.article.body = fix(base.article.body);
          base.article.keyPoints = base.article.keyPoints.map(fix);
        }
        return base;
      }
    }

    const repo = new FakeRepo();
    const service = new PublishingService(repo, new BadTeProvider(), {
      enabledLocales: LOCALES,
      allowMockPublish: false,
    });
    const result = await service.publishDraft(draft());
    expect(result.published).toBe(true);
    expect(result.locales).toEqual(['en', 'hi']);
    expect(result.translationIssues?.[0].locale).toBe('te');
  });
});
