/**
 * No-DB demo of the newsroom pipeline using the mock provider and an in-memory
 * repository. Proves the research→verify→select→write→QC→draft flow end to end
 * without Postgres or an AI key.
 *
 * Run: pnpm --filter @india-articles/backend newsroom:demo
 */
import { MockAiProvider } from './provider/mock-ai.provider';
import { InMemoryNewsroomRepository } from './repository/in-memory.repository';
import { NewsroomOrchestrator } from './orchestrator';

/* eslint-disable no-console */
async function main() {
  const repo = new InMemoryNewsroomRepository();
  const provider = new MockAiProvider();
  const orchestrator = new NewsroomOrchestrator(repo, provider, {
    selectionThreshold: 0.45,
    costBudgetUsd: 0,
  });

  const report = await orchestrator.runDailyCycle();

  console.log(`\nNewsroom cycle — provider="${report.provider}" isMock=${report.isMock}`);
  console.log('='.repeat(72));
  for (const c of report.categories) {
    const skip = c.skippedReason ? `  SKIP: ${c.skippedReason}` : '';
    console.log(
      `[${c.slug}] candidates=${c.candidates} verified=${c.verified} dup=${c.duplicates} ` +
        `rejected=${c.rejected} selected=${c.selected} drafted=${c.drafted}${skip}`,
    );
  }

  console.log('\nDrafts produced:');
  for (const d of report.drafts) {
    console.log(
      `  • [${d.categorySlug}] "${d.headline}" — ${d.sources} source(s) — ` +
        `QC ${d.qualityPassed ? 'PASS' : 'REVIEW'} — status=${d.status}`,
    );
  }

  console.log(
    `\nPersisted: ${repo.researchItems.length} research items, ${repo.drafts.length} drafts, ` +
      `${repo.agentRuns.length} agent runs. Total cost: $${report.totalCostUsd.toFixed(4)}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
