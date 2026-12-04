import { GeneratedImage } from '../../newsroom/provider/ai-provider';

export interface DraftForPublish {
  articleId: string;
  categoryId: string;
  isMock: boolean;
  qualityPassed: boolean;
  publishedAt: Date | null;
  en: {
    headline: string;
    summary: string;
    body: string;
    keyPoints: string[];
  };
  sources: Array<{ url: string; publisher?: string | null }>;
}

export interface TranslationData {
  slug: string;
  headline: string;
  summary: string;
  body: string;
  keyPoints: string[];
  seoTitle: string;
  seoDescription: string;
}

/** Persistence boundary for publishing. */
export abstract class PublishingRepository {
  abstract listApprovedDrafts(): Promise<DraftForPublish[]>;
  abstract upsertTranslation(
    articleId: string,
    locale: string,
    data: TranslationData,
  ): Promise<void>;
  abstract setFeaturedImage(articleId: string, image: GeneratedImage): Promise<void>;
  abstract markPublished(articleId: string, locales: string[], publishedAt: Date): Promise<void>;
}
