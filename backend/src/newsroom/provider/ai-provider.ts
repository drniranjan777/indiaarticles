import { Claim, FinancialReportDraft, ResearchCandidate, Source, WrittenArticle } from '../schemas';

export interface FinancialFactsheet {
  exchange: string;
  symbol: string;
  currency: string;
  timeframe: string;
  asOf: string;
  dataStatus: string;
  provider: string;
  isMock: boolean;
  close: number;
  change: number;
  changePct: number;
  trendState: string;
  momentumState: string;
  rsi: number | null;
  macd: number | null;
  ema50: number | null;
  ema200: number | null;
}

export interface FinancialReportResponse {
  report: FinancialReportDraft;
  usage: ProviderUsage;
}

export interface ProviderUsage {
  tokensInput: number;
  tokensOutput: number;
  costUsd: number;
}

export interface ResearchInput {
  categorySlug: string;
  categoryName: string;
}

export interface WritingInput {
  categoryName: string;
  title: string;
  summary?: string;
  claims: Claim[];
  sources: Source[];
}

export interface ResearchResponse {
  candidates: ResearchCandidate[];
  usage: ProviderUsage;
}

export interface WritingResponse {
  article: WrittenArticle;
  usage: ProviderUsage;
}

export interface TranslateInput {
  targetLocale: string;
  headline: string;
  summary: string;
  body: string;
  keyPoints: string[];
}

export interface TranslateResponse {
  article: WrittenArticle;
  usage: ProviderUsage;
}

export interface ImageInput {
  headline: string;
  summary?: string;
}

export interface GeneratedImage {
  url: string;
  alt: string;
  provider: string;
  isMock: boolean;
  licence: string;
  prompt?: string;
}

export interface ImageResponse {
  image: GeneratedImage;
  usage: ProviderUsage;
}

/**
 * The single boundary between the pipeline and any AI API. News research is
 * done here via web-search grounding (real provider) — never from model memory.
 * Used as the DI token as well as the type.
 */
export abstract class AiProvider {
  abstract readonly name: string;
  /** True for the local fixture provider; such output must never be published. */
  abstract readonly isMock: boolean;
  abstract research(input: ResearchInput): Promise<ResearchResponse>;
  abstract write(input: WritingInput): Promise<WritingResponse>;
  abstract translate(input: TranslateInput): Promise<TranslateResponse>;
  abstract generateImage(input: ImageInput): Promise<ImageResponse>;
  abstract writeFinancialReport(factsheet: FinancialFactsheet): Promise<FinancialReportResponse>;
}

export const ZERO_USAGE: ProviderUsage = { tokensInput: 0, tokensOutput: 0, costUsd: 0 };
