import { VerificationAgent } from './verification.agent';
import { CategoryInput } from '../pipeline-types';
import { ResearchCandidate } from '../schemas';

const category: CategoryInput = { slug: 'india-news', name: 'India News', dailyTarget: 1 };
const agent = new VerificationAgent();
const nowIso = () => new Date().toISOString();

describe('VerificationAgent', () => {
  it('rejects a candidate with an unsupported claim', () => {
    const candidate = {
      title: 'Something happened',
      claims: [{ text: 'unsupported', sourceUrls: [] }],
      sources: [],
    } as unknown as ResearchCandidate;

    const [item] = agent.verify([candidate], category);
    expect(item.status).toBe('rejected');
    expect(item.overallScore).toBe(0);
  });

  it('verifies and scores a well-sourced, recent, relevant candidate', () => {
    const candidate: ResearchCandidate = {
      title: 'Cabinet approves rural road connectivity funding',
      summary: 'The cabinet cleared funding for rural roads.',
      publishedAt: nowIso(),
      claims: [
        {
          text: 'The cabinet approved funding for the rural road programme.',
          sourceUrls: ['https://pib.gov.in/x', 'https://example-news.test/y'],
        },
      ],
      sources: [
        { url: 'https://pib.gov.in/x' },
        { url: 'https://example-news.test/y' },
      ],
    };

    const [item] = agent.verify([candidate], category);
    expect(item.status).toBe('verified');
    expect(item.overallScore).toBeGreaterThan(0.45);
    expect(item.clusterId).toBeTruthy();
  });

  it('flags a near-duplicate, keeping the stronger story', () => {
    const strong: ResearchCandidate = {
      title: 'Cabinet approves expansion of rural road connectivity programme',
      publishedAt: nowIso(),
      claims: [
        { text: 'funding approved', sourceUrls: ['https://pib.gov.in/a', 'https://example-news.test/a'] },
      ],
      sources: [{ url: 'https://pib.gov.in/a' }, { url: 'https://example-news.test/a' }],
    };
    const weak: ResearchCandidate = {
      title: 'Cabinet approves expansion of rural road connectivity programme funding',
      publishedAt: nowIso(),
      claims: [{ text: 'funding approved', sourceUrls: ['https://example-wire.test/b'] }],
      sources: [{ url: 'https://example-wire.test/b' }],
    };

    const result = agent.verify([weak, strong], category);
    const duplicates = result.filter((r) => r.status === 'duplicate');
    const verified = result.filter((r) => r.status === 'verified');
    expect(duplicates).toHaveLength(1);
    expect(verified).toHaveLength(1);
    // The representative is the stronger (more corroborated) story.
    expect(verified[0].candidate.title).toContain('Cabinet approves expansion of rural road connectivity programme');
  });
});
