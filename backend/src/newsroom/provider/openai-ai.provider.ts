import {
  AiProvider,
  FinancialFactsheet,
  FinancialReportResponse,
  ImageInput,
  ImageResponse,
  ProviderUsage,
  ResearchInput,
  ResearchResponse,
  TranslateInput,
  TranslateResponse,
  WritingInput,
  WritingResponse,
  ZERO_USAGE,
} from './ai-provider';
import { FinancialReportSchema, ResearchResultSchema, WrittenArticleSchema } from '../schemas';

export interface OpenAiProviderOptions {
  apiKey: string;
  researchModel: string;
  writingModel: string;
  baseUrl?: string;
  costPer1kInput?: number;
  costPer1kOutput?: number;
}

/**
 * Real provider: OpenAI Responses API with the built-in web_search tool.
 *
 * News research is grounded in live web search so returned claims carry real
 * source URLs. The model is instructed never to invent facts or sources.
 *
 * PENDING CONFIGURATION: requires a valid AI_API_KEY. This adapter is wired but
 * has not been exercised against the live API in this environment; verify the
 * response shape once a key is configured.
 */
export class OpenAiAiProvider extends AiProvider {
  readonly name = 'openai';
  readonly isMock = false;

  private readonly baseUrl: string;

  constructor(private readonly opts: OpenAiProviderOptions) {
    super();
    this.baseUrl = opts.baseUrl ?? 'https://api.openai.com/v1';
  }

  private cost(usage: { input_tokens?: number; output_tokens?: number } | undefined): ProviderUsage {
    const tokensInput = usage?.input_tokens ?? 0;
    const tokensOutput = usage?.output_tokens ?? 0;
    const costUsd =
      (tokensInput / 1000) * (this.opts.costPer1kInput ?? 0) +
      (tokensOutput / 1000) * (this.opts.costPer1kOutput ?? 0);
    return { tokensInput, tokensOutput, costUsd };
  }

  private async call(model: string, prompt: string): Promise<{ text: string; usage: ProviderUsage }> {
    const res = await fetch(`${this.baseUrl}/responses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.opts.apiKey}`,
      },
      body: JSON.stringify({
        model,
        tools: [{ type: 'web_search' }],
        input: prompt,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`OpenAI request failed (${res.status}): ${detail.slice(0, 500)}`);
    }
    const data: any = await res.json();
    // Prefer the convenience field; fall back to walking the output array.
    let text: string | undefined = data.output_text;
    if (!text && Array.isArray(data.output)) {
      for (const item of data.output) {
        for (const content of item.content ?? []) {
          if (typeof content.text === 'string') {
            text = (text ?? '') + content.text;
          }
        }
      }
    }
    if (!text) {
      throw new Error('OpenAI response contained no text output');
    }
    return { text, usage: this.cost(data.usage) };
  }

  private extractJson(text: string): unknown {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const raw = fenced ? fenced[1] : text;
    const start = raw.search(/[[{]/);
    if (start === -1) {
      throw new Error('No JSON found in model output');
    }
    return JSON.parse(raw.slice(start));
  }

  async research(input: ResearchInput): Promise<ResearchResponse> {
    const prompt = [
      `You are a news research agent for the "${input.categoryName}" category.`,
      'Use web search to find the most important, verifiable stories published in the last 48 hours.',
      'Return ONLY JSON: an array of candidates. Each candidate:',
      '{ "title", "summary", "url", "publisher", "publishedAt" (ISO),',
      '  "claims": [{ "text", "sourceUrls": [real URLs you found] }],',
      '  "sources": [{ "url", "publisher", "publishedAt" }] }.',
      'Every claim MUST cite at least one real source URL returned by search.',
      'Never invent facts, URLs, publishers or dates. If unsure, omit the item.',
    ].join('\n');

    const { text, usage } = await this.call(this.opts.researchModel, prompt);
    const parsed = ResearchResultSchema.safeParse(this.extractJson(text));
    if (!parsed.success) {
      throw new Error(`Research output failed schema validation: ${parsed.error.message}`);
    }
    return { candidates: parsed.data, usage };
  }

  async write(input: WritingInput): Promise<WritingResponse> {
    const prompt = [
      `Write an original news article for the "${input.categoryName}" category in English.`,
      `Headline topic: ${input.title}`,
      input.summary ? `Context: ${input.summary}` : '',
      'Base the article ONLY on these verified claims (do not add facts):',
      ...input.claims.map((c, i) => `${i + 1}. ${c.text}`),
      'Write in your own words; do not copy source prose. Return ONLY JSON:',
      '{ "headline", "summary", "body", "keyPoints": [...], "tags": [...] }.',
    ]
      .filter(Boolean)
      .join('\n');

    const { text, usage } = await this.call(this.opts.writingModel, prompt);
    const parsed = WrittenArticleSchema.safeParse(this.extractJson(text));
    if (!parsed.success) {
      throw new Error(`Writing output failed schema validation: ${parsed.error.message}`);
    }
    return { article: parsed.data, usage };
  }

  async translate(input: TranslateInput): Promise<TranslateResponse> {
    const prompt = [
      `Translate the following article into locale "${input.targetLocale}".`,
      'Preserve every name, number, date, quotation and factual meaning exactly.',
      `Headline: ${input.headline}`,
      `Summary: ${input.summary}`,
      `Body:\n${input.body}`,
      `Key points:\n${input.keyPoints.map((k, i) => `${i + 1}. ${k}`).join('\n')}`,
      'Return ONLY JSON: { "headline", "summary", "body", "keyPoints": [...], "tags": [...] }.',
    ].join('\n');

    const { text, usage } = await this.call(this.opts.writingModel, prompt);
    const parsed = WrittenArticleSchema.safeParse(this.extractJson(text));
    if (!parsed.success) {
      throw new Error(`Translation output failed schema validation: ${parsed.error.message}`);
    }
    return { article: parsed.data, usage };
  }

  async generateImage(input: ImageInput): Promise<ImageResponse> {
    const res = await fetch(`${this.baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.opts.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-image-1',
        prompt: `Editorial illustration for a news article: ${input.headline}`,
        size: '1024x1024',
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`OpenAI image request failed (${res.status}): ${detail.slice(0, 300)}`);
    }
    const data: any = await res.json();
    const url: string | undefined = data?.data?.[0]?.url;
    if (!url) {
      throw new Error('OpenAI image response contained no URL');
    }
    return {
      image: {
        url,
        alt: input.headline,
        provider: 'openai',
        isMock: false,
        licence: 'openai-generated',
        prompt: input.headline,
      },
      usage: ZERO_USAGE,
    };
  }

  async writeFinancialReport(fs: FinancialFactsheet): Promise<FinancialReportResponse> {
    const prompt = [
      `Write a short QUALITATIVE market report for ${fs.symbol} on ${fs.exchange}.`,
      `Context (do NOT restate these numbers): trend=${fs.trendState}, momentum=${fs.momentumState}, direction=${fs.change >= 0 ? 'up' : 'down'}.`,
      'CRITICAL: do not include ANY specific numbers, prices, percentages or dates in your text.',
      'Describe trend, momentum and levels only in words. The exact figures are added separately.',
      'Do not promise returns or give investment advice.',
      'Return ONLY JSON: { "headline", "summary", "narrative" }.',
    ].join('\n');

    const { text, usage } = await this.call(this.opts.writingModel, prompt);
    const parsed = FinancialReportSchema.safeParse(this.extractJson(text));
    if (!parsed.success) {
      throw new Error(`Financial report output failed schema validation: ${parsed.error.message}`);
    }
    return { report: parsed.data, usage };
  }
}
