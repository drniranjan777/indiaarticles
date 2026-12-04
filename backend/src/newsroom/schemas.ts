import { z } from 'zod';

/**
 * Typed I/O contracts for AI agents. Every payload crossing the AI boundary is
 * validated against these schemas, so a provider (real or mock) can never feed
 * malformed or unsourced data into the pipeline.
 */

export const SourceSchema = z.object({
  url: z.string().url(),
  publisher: z.string().optional(),
  publishedAt: z.string().optional(), // ISO 8601
});
export type Source = z.infer<typeof SourceSchema>;

export const ClaimSchema = z.object({
  text: z.string().min(1),
  // Every material claim must map to at least one supporting source URL.
  sourceUrls: z.array(z.string().url()).min(1),
});
export type Claim = z.infer<typeof ClaimSchema>;

export const ResearchCandidateSchema = z.object({
  title: z.string().min(1),
  summary: z.string().optional(),
  url: z.string().url().optional(),
  publisher: z.string().optional(),
  publishedAt: z.string().optional(),
  claims: z.array(ClaimSchema).min(1),
  sources: z.array(SourceSchema).min(1),
});
export type ResearchCandidate = z.infer<typeof ResearchCandidateSchema>;

export const ResearchResultSchema = z.array(ResearchCandidateSchema);

export const WrittenArticleSchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  body: z.string().min(1),
  keyPoints: z.array(z.string().min(1)).min(1),
  tags: z.array(z.string()),
});
export type WrittenArticle = z.infer<typeof WrittenArticleSchema>;

/** A financial report is a QUALITATIVE narrative only — no figures. All numbers
 * are injected separately from the validated deterministic engine output. */
export const FinancialReportSchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  narrative: z.string().min(1),
});
export type FinancialReportDraft = z.infer<typeof FinancialReportSchema>;
