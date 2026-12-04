import { ResearchCandidateSchema, WrittenArticleSchema } from './schemas';

describe('newsroom schemas', () => {
  it('rejects a claim with no source URLs', () => {
    const result = ResearchCandidateSchema.safeParse({
      title: 'x',
      claims: [{ text: 'a claim', sourceUrls: [] }],
      sources: [{ url: 'https://example.test/a' }],
    });
    expect(result.success).toBe(false);
  });

  it('accepts a well-formed candidate', () => {
    const result = ResearchCandidateSchema.safeParse({
      title: 'A story',
      claims: [{ text: 'a claim', sourceUrls: ['https://example.test/a'] }],
      sources: [{ url: 'https://example.test/a' }],
    });
    expect(result.success).toBe(true);
  });

  it('requires at least one key point in a written article', () => {
    const result = WrittenArticleSchema.safeParse({
      headline: 'H',
      summary: 'S',
      body: 'B',
      keyPoints: [],
      tags: [],
    });
    expect(result.success).toBe(false);
  });
});
