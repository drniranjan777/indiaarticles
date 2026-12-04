import { FinancialValidationIssue } from '../validation.service';

export interface CreateReportDraftInput {
  exchange: string;
  symbol: string;
  isMock: boolean;
  status: 'approved' | 'in_review';
  headline: string;
  summary: string;
  body: string;
  keyPoints: string[];
  provider: string;
  validationPassed: boolean;
  validationIssues: FinancialValidationIssue[];
  snapshot: unknown;
}

export abstract class FinancialReportRepository {
  abstract createReportDraft(input: CreateReportDraftInput): Promise<string>;
  abstract listReports(): Promise<unknown[]>;
}
