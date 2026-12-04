import { randomUUID } from 'crypto';
import { ResearchCandidate } from '../schemas';
import { CategoryInput, VerifiedItem } from '../pipeline-types';
import { keywordOverlap, textSimilarity } from '../util/text';

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'india-news': ['india', 'cabinet', 'government', 'policy', 'state', 'court', 'programme', 'funding'],
  'world-news': ['global', 'international', 'diplomacy', 'summit', 'conflict', 'nations'],
  'technology-ai': ['technology', 'ai', 'model', 'startup', 'software', 'open', 'source', 'research'],
  'business-economy': ['business', 'economy', 'services', 'sector', 'survey', 'orders', 'companies', 'bank'],
  'stock-market-finance': ['market', 'stocks', 'index', 'equities', 'earnings', 'ipo'],
  'entertainment': ['film', 'cinema', 'ott', 'celebrity', 'television', 'release'],
  'sports': ['cricket', 'football', 'match', 'tournament', 'olympics', 'team'],
  'lifestyle': ['health', 'food', 'travel', 'wellness', 'culture'],
  'science-environment': ['research', 'climate', 'space', 'energy', 'environment', 'study'],
  'agriculture': ['farming', 'crop', 'rural', 'agriculture', 'market', 'policy'],
};

/** De-duplication threshold on title similarity (shingle Jaccard). */
const DUP_THRESHOLD = 0.45;

/**
 * Scores candidates for reliability, relevance, recency and evidence strength,
 * rejects unsupported claims, and clusters near-duplicates keeping the strongest.
 * Pure (no I/O) so it is fully unit-testable.
 */
export class VerificationAgent {
  readonly key = 'verification';

  verify(candidates: ResearchCandidate[], category: CategoryInput): VerifiedItem[] {
    const scored = candidates.map((c) => this.score(c, category));
    return this.cluster(scored);
  }

  private domainTrust(url: string): number {
    let host = '';
    try {
      host = new URL(url).hostname.toLowerCase();
    } catch {
      return 0.4;
    }
    if (host.endsWith('.gov.in') || host.includes('.gov') || host.includes('nic.in')) return 0.9;
    if (['sebi', 'rbi', 'nseindia', 'bseindia'].some((r) => host.includes(r))) return 0.9;
    if (['reuters', 'pti', 'ani', 'thehindu', 'indianexpress', 'bbc'].some((a) => host.includes(a)))
      return 0.8;
    if (host.endsWith('.test')) return 0.55; // dev/mock placeholder domains
    return 0.6;
  }

  private recency(publishedAt?: string): number {
    if (!publishedAt) return 0.5;
    const ts = Date.parse(publishedAt);
    if (Number.isNaN(ts)) return 0.5;
    const hours = (Date.now() - ts) / 3_600_000;
    if (hours < 0) return 0.5; // future-dated; treat as uncertain
    if (hours <= 24) return 1.0;
    if (hours <= 48) return 0.8;
    if (hours <= 168) return 0.6;
    return 0.3;
  }

  private score(candidate: ResearchCandidate, category: CategoryInput): VerifiedItem {
    const zeros = { reliability: 0, relevance: 0, recency: 0, evidence: 0, overallScore: 0 };

    // Every material claim must carry at least one supporting source URL.
    const unsupported = candidate.claims.some((c) => c.sourceUrls.length === 0);
    if (unsupported || candidate.sources.length === 0) {
      return {
        candidate,
        ...zeros,
        clusterId: null,
        status: 'rejected',
        rejectionReason: 'Unsupported claim or missing sources',
      };
    }

    const reliability =
      candidate.sources.reduce((acc, s) => acc + this.domainTrust(s.url), 0) /
      candidate.sources.length;

    const text = [candidate.title, candidate.summary ?? '', ...candidate.claims.map((c) => c.text)].join(
      ' ',
    );
    const keywords = CATEGORY_KEYWORDS[category.slug] ?? category.name.toLowerCase().split(/\s+/);
    const relevance = Math.min(1, 0.25 + keywordOverlap(text, keywords));

    const recency = this.recency(candidate.publishedAt);

    const corroborated = candidate.claims.filter((c) => c.sourceUrls.length >= 2).length;
    const evidence = corroborated / candidate.claims.length;

    const overallScore =
      0.3 * reliability + 0.3 * relevance + 0.2 * recency + 0.2 * evidence;

    return {
      candidate,
      reliability,
      relevance,
      recency,
      evidence,
      overallScore,
      clusterId: null,
      status: 'verified',
    };
  }

  private cluster(items: VerifiedItem[]): VerifiedItem[] {
    const verified = items
      .filter((i) => i.status === 'verified')
      .sort((a, b) => b.overallScore - a.overallScore);
    const rejected = items.filter((i) => i.status !== 'verified');

    const representatives: VerifiedItem[] = [];
    for (const item of verified) {
      const dup = representatives.find(
        (rep) => textSimilarity(rep.candidate.title, item.candidate.title) >= DUP_THRESHOLD,
      );
      if (dup) {
        item.status = 'duplicate';
        item.clusterId = dup.clusterId;
        item.rejectionReason = 'Near-duplicate of a higher-ranked story';
      } else {
        item.clusterId = randomUUID();
        representatives.push(item);
      }
    }
    return [...verified, ...rejected];
  }
}
