import { randomUUID } from 'crypto';
import {
  ActiveCategory,
  AgentRunInput,
  CreateDraftInput,
  NewsroomRepository,
  SaveResearchItemInput,
} from './newsroom.repository';

const DEFAULT_CATEGORIES: ActiveCategory[] = [
  { id: randomUUID(), slug: 'india-news', name: 'India News', dailyTarget: 1 },
  { id: randomUUID(), slug: 'world-news', name: 'World News', dailyTarget: 1 },
  { id: randomUUID(), slug: 'technology-ai', name: 'Technology & AI', dailyTarget: 1 },
  { id: randomUUID(), slug: 'business-economy', name: 'Business & Economy', dailyTarget: 1 },
];

export interface StoredResearchItem extends SaveResearchItemInput {
  id: string;
  status: string;
}

export interface StoredDraft extends CreateDraftInput {
  id: string;
}

/** In-memory repository for the no-DB demo and unit tests. */
export class InMemoryNewsroomRepository extends NewsroomRepository {
  readonly researchItems: StoredResearchItem[] = [];
  readonly drafts: StoredDraft[] = [];
  readonly agentRuns: AgentRunInput[] = [];
  readonly workflowRuns: Array<{ id: string; status: string }> = [];

  constructor(private readonly categories: ActiveCategory[] = DEFAULT_CATEGORIES) {
    super();
  }

  async createWorkflowRun(): Promise<string | null> {
    const id = randomUUID();
    this.workflowRuns.push({ id, status: 'running' });
    return id;
  }

  async completeWorkflowRun(id: string | null, status: 'completed' | 'failed'): Promise<void> {
    const run = this.workflowRuns.find((r) => r.id === id);
    if (run) run.status = status;
  }

  async listActiveCategories(): Promise<ActiveCategory[]> {
    return this.categories;
  }

  async saveResearchItem(input: SaveResearchItemInput): Promise<string> {
    const id = randomUUID();
    this.researchItems.push({ ...input, id, status: input.item.status });
    return id;
  }

  async updateResearchStatus(id: string, status: 'drafted' | 'selected'): Promise<void> {
    const item = this.researchItems.find((r) => r.id === id);
    if (item) item.status = status;
  }

  async createDraft(input: CreateDraftInput): Promise<string> {
    const id = randomUUID();
    this.drafts.push({ ...input, id });
    return id;
  }

  async recordAgentRun(input: AgentRunInput): Promise<void> {
    this.agentRuns.push(input);
  }
}
