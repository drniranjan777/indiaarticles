import { ResearchCandidate } from './schemas';

export interface CategoryInput {
  id?: string;
  slug: string;
  name: string;
  dailyTarget: number;
}

export type VerifiedStatus = 'verified' | 'rejected' | 'duplicate';

export interface VerifiedItem {
  candidate: ResearchCandidate;
  reliability: number;
  relevance: number;
  recency: number;
  evidence: number;
  overallScore: number;
  clusterId: string | null;
  status: VerifiedStatus;
  rejectionReason?: string;
}

export interface QualityCheckDetail {
  key: string;
  passed: boolean;
  detail: string;
}

export interface QualityResult {
  passed: boolean;
  score: number;
  checks: QualityCheckDetail[];
}
