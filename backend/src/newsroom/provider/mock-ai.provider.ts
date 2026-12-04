import {
  AiProvider,
  FinancialFactsheet,
  FinancialReportResponse,
  ImageInput,
  ImageResponse,
  ResearchInput,
  ResearchResponse,
  TranslateInput,
  TranslateResponse,
  WritingInput,
  WritingResponse,
  ZERO_USAGE,
} from './ai-provider';
import { ResearchCandidate } from '../schemas';
import { slugify } from '../util/text';

/**
 * Deterministic fixture provider for local development and tests.
 *
 * IMPORTANT: output is clearly flagged as mock (`isMock = true`). The pipeline
 * records `isMock` on every item/draft and must never auto-publish mock
 * content. This exists so the full research→verify→write flow can be exercised
 * without a live AI key or network access.
 */
export class MockAiProvider extends AiProvider {
  readonly name = 'mock';
  readonly isMock = true;

  private hoursAgo(h: number): string {
    return new Date(Date.now() - h * 3_600_000).toISOString();
  }

  private fixtures(slug: string): ResearchCandidate[] {
    const base: Record<string, ResearchCandidate[]> = {
      'india-news': [
        {
          title: 'Union cabinet approves expansion of rural road connectivity programme',
          summary: 'The cabinet cleared additional funding to extend all-weather rural roads.',
          url: 'https://pib.gov.in/mock/rural-roads',
          publisher: 'Press Information Bureau',
          publishedAt: this.hoursAgo(6),
          claims: [
            {
              text: 'The cabinet approved additional funding for the rural road connectivity programme.',
              sourceUrls: ['https://pib.gov.in/mock/rural-roads', 'https://example-news.test/roads'],
            },
            {
              text: 'The programme targets all-weather road access for remaining eligible habitations.',
              sourceUrls: ['https://pib.gov.in/mock/rural-roads'],
            },
          ],
          sources: [
            { url: 'https://pib.gov.in/mock/rural-roads', publisher: 'Press Information Bureau', publishedAt: this.hoursAgo(6) },
            { url: 'https://example-news.test/roads', publisher: 'Example News', publishedAt: this.hoursAgo(5) },
          ],
        },
        {
          // Near-duplicate of the above to exercise de-duplication.
          title: 'Cabinet approves expansion of rural road connectivity programme funding',
          summary: 'Cabinet clears more money for all-weather rural roads.',
          url: 'https://example-wire.test/roads-dup',
          publisher: 'Example Wire',
          publishedAt: this.hoursAgo(5),
          claims: [
            {
              text: 'The cabinet approved more funding for rural road connectivity.',
              sourceUrls: ['https://example-wire.test/roads-dup'],
            },
          ],
          sources: [
            { url: 'https://example-wire.test/roads-dup', publisher: 'Example Wire', publishedAt: this.hoursAgo(5) },
          ],
        },
      ],
      'technology-ai': [
        {
          title: 'Indian startup releases open-source speech model for Indian languages',
          summary: 'A Bengaluru startup published an open-source speech-recognition model covering several Indian languages.',
          url: 'https://example-tech.test/speech-model',
          publisher: 'Example Tech',
          publishedAt: this.hoursAgo(8),
          claims: [
            {
              text: 'The startup released an open-source speech-recognition model for multiple Indian languages.',
              sourceUrls: ['https://example-tech.test/speech-model', 'https://example-research.test/speech'],
            },
            {
              text: 'The model was published under a permissive licence for research and commercial use.',
              sourceUrls: ['https://example-tech.test/speech-model'],
            },
          ],
          sources: [
            { url: 'https://example-tech.test/speech-model', publisher: 'Example Tech', publishedAt: this.hoursAgo(8) },
            { url: 'https://example-research.test/speech', publisher: 'Example Research', publishedAt: this.hoursAgo(9) },
          ],
        },
      ],
      'business-economy': [
        {
          title: 'Services sector activity rises in latest monthly survey',
          summary: 'A monthly business survey indicated an uptick in services activity driven by new orders.',
          url: 'https://example-biz.test/services-pmi',
          publisher: 'Example Business',
          publishedAt: this.hoursAgo(10),
          claims: [
            {
              text: 'The latest monthly survey reported an increase in services-sector activity.',
              sourceUrls: ['https://example-biz.test/services-pmi', 'https://example-data.test/pmi'],
            },
          ],
          sources: [
            { url: 'https://example-biz.test/services-pmi', publisher: 'Example Business', publishedAt: this.hoursAgo(10) },
            { url: 'https://example-data.test/pmi', publisher: 'Example Data', publishedAt: this.hoursAgo(11) },
          ],
        },
      ],
    };

    if (base[slug]) {
      return base[slug];
    }
    // Generic fallback so every active category yields a candidate in dev.
    return [
      {
        title: `Developments reported in ${slug.replace(/-/g, ' ')}`,
        summary: `A roundup of verified developments relevant to ${slug.replace(/-/g, ' ')}.`,
        url: `https://example-news.test/${slug}`,
        publisher: 'Example News',
        publishedAt: this.hoursAgo(7),
        claims: [
          {
            text: `Multiple outlets reported notable developments in ${slug.replace(/-/g, ' ')} today.`,
            sourceUrls: [`https://example-news.test/${slug}`, `https://example-wire.test/${slug}`],
          },
        ],
        sources: [
          { url: `https://example-news.test/${slug}`, publisher: 'Example News', publishedAt: this.hoursAgo(7) },
          { url: `https://example-wire.test/${slug}`, publisher: 'Example Wire', publishedAt: this.hoursAgo(8) },
        ],
      },
    ];
  }

  async research(input: ResearchInput): Promise<ResearchResponse> {
    return { candidates: this.fixtures(input.categorySlug), usage: ZERO_USAGE };
  }

  async write(input: WritingInput): Promise<WritingResponse> {
    // Compose an original article in the platform's own wording from the
    // verified claims — it does not copy source prose.
    const lead = `${input.title.replace(/\.$/, '')}. ${input.summary ?? ''}`.trim();
    const paragraphs = input.claims.map(
      (c, i) => `In the ${i === 0 ? 'headline' : 'latest'} development, ${c.text.charAt(0).toLowerCase()}${c.text.slice(1)}`,
    );
    const closing =
      'This report is compiled from the cited sources listed below; readers can follow the links for the primary material.';
    const body = [lead, ...paragraphs, closing].join('\n\n');

    return {
      article: {
        headline: input.title,
        summary: input.summary ?? input.claims[0].text,
        body,
        keyPoints: input.claims.map((c) => c.text),
        tags: [input.categoryName.toLowerCase().replace(/\s+/g, '-')],
      },
      usage: ZERO_USAGE,
    };
  }

  async translate(input: TranslateInput): Promise<TranslateResponse> {
    // Deterministic placeholder "translation": the locale is tagged and the
    // original text (including every number, date and quotation) is preserved so
    // the translation-consistency validator passes. Clearly not a real
    // translation — isMock guards publication.
    const tag = `[${input.targetLocale}]`;
    return {
      article: {
        headline: `${tag} ${input.headline}`,
        summary: `${tag} ${input.summary}`,
        body: `${tag}\n\n${input.body}`,
        keyPoints: input.keyPoints.map((k) => `${tag} ${k}`),
        tags: [input.targetLocale],
      },
      usage: ZERO_USAGE,
    };
  }

  async generateImage(input: ImageInput): Promise<ImageResponse> {
    return {
      image: {
        url: `https://placeholder.test/${slugify(input.headline)}.png`,
        alt: input.headline,
        provider: 'mock',
        isMock: true,
        licence: 'mock-dev',
        prompt: input.headline,
      },
      usage: ZERO_USAGE,
    };
  }

  async writeFinancialReport(fs: FinancialFactsheet): Promise<FinancialReportResponse> {
    // Qualitative narrative ONLY — never any figures. The validator rejects any
    // report that contains numbers; all numbers are injected from the engine.
    const trend: Record<string, string> = {
      bullish: 'an uptrend',
      bearish: 'a downtrend',
      mixed: 'a mixed trend',
      unknown: 'an unclear trend',
    };
    const momentum: Record<string, string> = {
      overbought: 'overbought',
      oversold: 'oversold',
      neutral: 'neutral',
      unknown: 'unclear',
    };
    const direction = fs.change >= 0 ? 'higher' : 'lower';
    const trendPhrase = trend[fs.trendState] ?? 'a mixed trend';
    const momentumPhrase = momentum[fs.momentumState] ?? 'neutral';

    return {
      report: {
        headline: `${fs.symbol}: ${fs.trendState} trend as the index closes ${direction}`,
        summary: `${fs.symbol} on ${fs.exchange} is in ${trendPhrase} with ${momentumPhrase} momentum in the latest session.`,
        narrative: [
          `${fs.symbol} finished the latest session ${direction}, consistent with ${trendPhrase}.`,
          `Momentum is ${momentumPhrase}, with price trading relative to its short- and long-term moving averages.`,
          `Watch the pivot and nearby support and resistance for confirmation. Exact figures and the data timestamp are listed with this report.`,
        ].join('\n\n'),
      },
      usage: ZERO_USAGE,
    };
  }
}
