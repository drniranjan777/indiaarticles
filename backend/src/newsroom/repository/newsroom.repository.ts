import { WrittenArticle } from '../schemas';
import { CategoryInput, QualityResult, VerifiedItem } from '../pipeline-types';

export interface ActiveCategory extends CategoryInput {
  id: string;
}

export interface SaveResearchItemInput {
  workflowRunId: string | null;
  categoryId: string | null;
  provider: string;
  isMock: boolean;
  item: VerifiedItem;
}

export interface CreateDraftInput {
  workflowRunId: string | null;
  categoryId: string;
  researchItemId: string | null;
  provider: string;
  isMock: boolean;
  item: VerifiedItem;
  article: WrittenArticle;
  quality: QualityResult;
  status: 'approved' | 'in_review';
}

export interface AgentRunInput {
  workflowRunId: string | null;
  agentKey: string;
  status: 'succeeded' | 'failed' | 'skipped';
  model?: string;
  tokensInput?: number;
  tokensOutput?: number;
  costUsd?: number;
  error?: string;
}

/**
 * Persistence boundary for the newsroom pipeline. Implemented by a Prisma-backed
 * repository (app) and an in-memory one (tests + the no-DB demo).
 */
export abstract class NewsroomRepository {
  abstract createWorkflowRun(): Promise<string | null>;
  abstract completeWorkflowRun(
    id: string | null,
    status: 'completed' | 'failed',
    metadata?: unknown,
  ): Promise<void>;
  abstract listActiveCategories(): Promise<ActiveCategory[]>;
  abstract saveResearchItem(input: SaveResearchItemInput): Promise<string>;
  abstract updateResearchStatus(
    id: string,
    status: 'drafted' | 'selected',
  ): Promise<void>;
  abstract createDraft(input: CreateDraftInput): Promise<string>;
  abstract recordAgentRun(input: AgentRunInput): Promise<void>;
}
