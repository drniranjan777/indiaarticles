import { NewsroomOrchestrator } from './orchestrator';
import { MockAiProvider } from './provider/mock-ai.provider';
import { InMemoryNewsroomRepository } from './repository/in-memory.repository';

describe('NewsroomOrchestrator (mock provider, in-memory repo)', () => {
  it('runs a full cycle and produces source-backed drafts', async () => {
    const repo = new InMemoryNewsroomRepository();
    const provider = new MockAiProvider();
    const orchestrator = new NewsroomOrchestrator(repo, provider, {
      selectionThreshold: 0.45,
      costBudgetUsd: 0,
    });

    const report = await orchestrator.runDailyCycle();

    expect(report.isMock).toBe(true);
    expect(report.drafts.length).toBeGreaterThan(0);
    // Every draft is backed by at least one source.
    for (const draft of report.drafts) {
      expect(draft.sources).toBeGreaterThan(0);
      expect(['approved', 'in_review']).toContain(draft.status);
    }
    // Research items were persisted (candidates, including rejected/duplicate).
    expect(repo.researchItems.length).toBeGreaterThan(0);
    // India News fixtures include a near-duplicate that must be flagged.
    const india = report.categories.find((c) => c.slug === 'india-news');
    expect(india).toBeDefined();
    expect(india!.duplicates).toBeGreaterThanOrEqual(1);
    // Drafts are marked as mock so they can never be auto-published.
    expect(repo.drafts.every((d) => d.isMock)).toBe(true);
  });

  it('skips a category when nothing clears the threshold', async () => {
    const repo = new InMemoryNewsroomRepository([
      { id: 'cat-1', slug: 'india-news', name: 'India News', dailyTarget: 1 },
    ]);
    const provider = new MockAiProvider();
    const orchestrator = new NewsroomOrchestrator(repo, provider, {
      selectionThreshold: 0.99, // impossibly high → everything skipped
      costBudgetUsd: 0,
    });

    const report = await orchestrator.runDailyCycle();
    expect(report.drafts).toHaveLength(0);
    expect(report.categories[0].skippedReason).toMatch(/threshold/i);
  });
});
