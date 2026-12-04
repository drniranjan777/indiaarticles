import { QualityControlAgent } from './quality-control.agent';
import { VerifiedItem } from '../pipeline-types';
import { ResearchCandidate, WrittenArticle } from '../schemas';

const qc = new QualityControlAgent();

function itemWithClaim(claimText: string): VerifiedItem {
  const candidate: ResearchCandidate = {
    title: 'Topic',
    summary: 'A short summary.',
    claims: [{ text: claimText, sourceUrls: ['https://pib.gov.in/x'] }],
    sources: [{ url: 'https://pib.gov.in/x' }],
  };
  return {
    candidate,
    reliability: 0.9,
    relevance: 0.6,
    recency: 1,
    evidence: 0,
    overallScore: 0.7,
    clusterId: 'c1',
    status: 'verified',
  };
}

const SHORT_CLAIM = 'the cabinet approved funding for rural roads';
const LONG_CLAIM =
  'the state cabinet on wednesday approved a substantial increase in funding for the rural ' +
  'road connectivity programme covering several districts and additional all weather roads for ' +
  'remaining eligible habitations across the region over the coming financial year';

describe('QualityControlAgent', () => {
  it('passes an original, traceable, well-formed draft', () => {
    const article: WrittenArticle = {
      headline: 'Headline',
      summary: 'A short summary.',
      body:
        'This is an original news report written in the platform voice. '.repeat(8) +
        'It explains that the cabinet approved funding for rural roads, with context and analysis.',
      keyPoints: [SHORT_CLAIM],
      tags: ['india-news'],
    };
    const result = qc.check(article, itemWithClaim(SHORT_CLAIM));
    expect(result.passed).toBe(true);
    expect(result.score).toBe(1);
  });

  it('fails originality when the body copies the source reference verbatim', () => {
    const article: WrittenArticle = {
      headline: 'Headline',
      summary: 'A short summary.',
      body: LONG_CLAIM, // verbatim copy of the source claim
      keyPoints: [LONG_CLAIM],
      tags: [],
    };
    const result = qc.check(article, itemWithClaim(LONG_CLAIM));
    expect(result.passed).toBe(false);
    expect(result.checks.find((c) => c.key === 'originality')?.passed).toBe(false);
  });
});
