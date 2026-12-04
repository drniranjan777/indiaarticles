import { ResearchCandidate } from './schemas';
import { ResearchAgent } from './agents/research.agent';
import { VerificationAgent } from './agents/verification.agent';
import { StorySelectionAgent } from './agents/story-selection.agent';
import { WritingAgent } from './agents/writing.agent';
import { QualityControlAgent } from './agents/quality-control.agent';
import { AiProvider } from './provider/ai-provider';
import { NewsroomRepository } from './repository/newsroom.repository';

export interface OrchestratorOptions {
  selectionThreshold: number;
  costBudgetUsd: number;
}

export interface CategoryReport {
  slug: string;
  name: string;
  candidates: number;
  verified: number;
  duplicates: number;
  rejected: number;
  selected: number;
  drafted: number;
  skippedReason?: string;
}

export interface DraftReport {
  articleId: string;
  categorySlug: string;
  headline: string;
  sources: number;
  qualityPassed: boolean;
  status: 'approved' | 'in_review';
}

export interface CycleReport {
  workflowRunId: string | null;
  provider: string;
  isMock: boolean;
  categories: CategoryReport[];
  drafts: DraftReport[];
  totalCostUsd: number;
}

/**
 * Runs one daily newsroom cycle: research → verify → select → write → QC → draft,
 * per active category. One qualifying story per category or skip; bounded by an
 * optional AI cost budget. Failures in one category never abort the whole run.
 */
export class NewsroomOrchestrator {
  private readonly research = new ResearchAgent();
  private readonly verification = new VerificationAgent();
  private readonly selection = new StorySelectionAgent();
  private readonly writing = new WritingAgent();
  private readonly qc = new QualityControlAgent();

  constructor(
    private readonly repo: NewsroomRepository,
    private readonly provider: AiProvider,
    private readonly options: OrchestratorOptions,
  ) {}

  async runDailyCycle(): Promise<CycleReport> {
    const workflowRunId = await this.repo.createWorkflowRun();
    const categories = await this.repo.listActiveCategories();
    const report: CycleReport = {
      workflowRunId,
      provider: this.provider.name,
      isMock: this.provider.isMock,
      categories: [],
      drafts: [],
      totalCostUsd: 0,
    };
    let budgetExceeded = false;

    try {
      for (const category of categories) {
        const cat: CategoryReport = {
          slug: category.slug,
          name: category.name,
          candidates: 0,
          verified: 0,
          duplicates: 0,
          rejected: 0,
          selected: 0,
          drafted: 0,
        };

        if (budgetExceeded) {
          cat.skippedReason = 'AI cost budget reached';
          await this.repo.recordAgentRun({
            workflowRunId,
            agentKey: 'orchestrator',
            status: 'skipped',
          });
          report.categories.push(cat);
          continue;
        }

        try {
          // Research
          const research = await this.research.run(category, this.provider);
          report.totalCostUsd += research.usage.costUsd;
          await this.repo.recordAgentRun({
            workflowRunId,
            agentKey: 'research',
            status: 'succeeded',
            model: this.provider.name,
            tokensInput: research.usage.tokensInput,
            tokensOutput: research.usage.tokensOutput,
            costUsd: research.usage.costUsd,
          });
          cat.candidates = research.candidates.length;

          // Verify + persist all research items
          const verified = this.verification.verify(research.candidates, category);
          const idByCandidate = new Map<ResearchCandidate, string>();
          for (const v of verified) {
            const id = await this.repo.saveResearchItem({
              workflowRunId,
              categoryId: category.id,
              provider: this.provider.name,
              isMock: this.provider.isMock,
              item: v,
            });
            idByCandidate.set(v.candidate, id);
          }
          cat.verified = verified.filter((v) => v.status === 'verified').length;
          cat.duplicates = verified.filter((v) => v.status === 'duplicate').length;
          cat.rejected = verified.filter((v) => v.status === 'rejected').length;
          await this.repo.recordAgentRun({
            workflowRunId,
            agentKey: 'verification',
            status: 'succeeded',
          });

          // Select
          const selected = this.selection.select(verified, category, this.options.selectionThreshold);
          cat.selected = selected.length;
          await this.repo.recordAgentRun({
            workflowRunId,
            agentKey: 'story_selection',
            status: 'succeeded',
          });
          if (selected.length === 0) {
            cat.skippedReason = 'No story met the quality threshold';
            report.categories.push(cat);
            continue;
          }

          // Write + QC + draft
          for (const sel of selected) {
            const researchItemId = idByCandidate.get(sel.candidate) ?? null;
            if (researchItemId) {
              await this.repo.updateResearchStatus(researchItemId, 'selected');
            }

            const written = await this.writing.run(sel, category, this.provider);
            report.totalCostUsd += written.usage.costUsd;
            await this.repo.recordAgentRun({
              workflowRunId,
              agentKey: 'writing',
              status: 'succeeded',
              model: this.provider.name,
              tokensInput: written.usage.tokensInput,
              tokensOutput: written.usage.tokensOutput,
              costUsd: written.usage.costUsd,
            });

            const quality = this.qc.check(written.article, sel);
            await this.repo.recordAgentRun({
              workflowRunId,
              agentKey: 'quality_control',
              status: quality.passed ? 'succeeded' : 'failed',
            });

            const status: 'approved' | 'in_review' = quality.passed ? 'approved' : 'in_review';
            const articleId = await this.repo.createDraft({
              workflowRunId,
              categoryId: category.id,
              researchItemId,
              provider: this.provider.name,
              isMock: this.provider.isMock,
              item: sel,
              article: written.article,
              quality,
              status,
            });
            cat.drafted++;
            report.drafts.push({
              articleId,
              categorySlug: category.slug,
              headline: written.article.headline,
              sources: sel.candidate.sources.length,
              qualityPassed: quality.passed,
              status,
            });

            if (this.options.costBudgetUsd > 0 && report.totalCostUsd >= this.options.costBudgetUsd) {
              budgetExceeded = true;
            }
          }
        } catch (err) {
          cat.skippedReason = `Error: ${(err as Error).message}`;
          await this.repo.recordAgentRun({
            workflowRunId,
            agentKey: 'orchestrator',
            status: 'failed',
            error: (err as Error).message,
          });
        }

        report.categories.push(cat);
      }

      await this.repo.completeWorkflowRun(workflowRunId, 'completed', {
        drafts: report.drafts.length,
      });
    } catch (err) {
      await this.repo.completeWorkflowRun(workflowRunId, 'failed', {
        error: (err as Error).message,
      });
      throw err;
    }

    return report;
  }
}
