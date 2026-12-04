import { slugify } from '../newsroom/util/text';

export interface HreflangAlternate {
  locale: string;
  path: string;
}

export interface NewsArticleStructuredData {
  '@context': 'https://schema.org';
  '@type': 'NewsArticle';
  headline: string;
  description: string;
  inLanguage: string;
  mainEntityOfPage: string;
  image: string[];
  datePublished: string;
  dateModified: string;
  isAccessibleForFree: true;
  citation: string[];
}

/**
 * Pure SEO builders: slugs, canonical paths, hreflang alternates and
 * `NewsArticle` JSON-LD. No I/O, so fully unit-testable.
 */
export class SeoService {
  slug(headline: string): string {
    return slugify(headline);
  }

  seoTitle(headline: string): string {
    return headline.slice(0, 60);
  }

  seoDescription(summary: string): string {
    return summary.slice(0, 160);
  }

  canonicalPath(locale: string, slug: string): string {
    return `/${locale}/article/${slug}`;
  }

  hreflang(slugByLocale: Record<string, string>): HreflangAlternate[] {
    return Object.entries(slugByLocale).map(([locale, slug]) => ({
      locale,
      path: this.canonicalPath(locale, slug),
    }));
  }

  structuredData(input: {
    headline: string;
    description: string;
    locale: string;
    slug: string;
    images: string[];
    datePublished: string;
    dateModified: string;
    sourceUrls: string[];
  }): NewsArticleStructuredData {
    return {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: input.headline,
      description: input.description,
      inLanguage: input.locale,
      mainEntityOfPage: this.canonicalPath(input.locale, input.slug),
      image: input.images,
      datePublished: input.datePublished,
      dateModified: input.dateModified,
      isAccessibleForFree: true,
      citation: input.sourceUrls,
    };
  }
}
