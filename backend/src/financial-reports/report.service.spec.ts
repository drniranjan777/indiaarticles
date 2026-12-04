import { FinancialReportService } from './report.service';
import { FinancialDataSource } from './data-source';
import { AnalysisResponse } from './factsheet';
import {
  CreateReportDraftInput,
  FinancialReportRepository,
} from './repository/financial-report.repository';
import { MockAiProvider } from '../newsroom/provider/mock-ai.provider';
import { FinancialFactsheet, FinancialReportResponse } from '../newsroom/provider/ai-provider';

class FakeRepo extends FinancialReportRepository {
  drafts: CreateReportDraftInput[] = [];
  async createReportDraft(input: CreateReportDraftInput): Promise<string> {
    this.drafts.push(input);
    return `art-${this.drafts.length}`;
  }
  async listReports(): Promise<unknown[]> {
    return this.drafts;
  }
}

class FakeSource extends FinancialDataSource {
  constructor(private readonly a: AnalysisResponse) {
    super();
  }
  async getAnalysis(): Promise<AnalysisResponse> {
    return this.a;
  }
}

function analysis(): AnalysisResponse {
  return {
    instrument: { exchange: 'NSE', symbol: 'NIFTY50', currency: 'INR', timeframe: '1d' },
    provenance: {
      provider: 'mock',
      is_mock: true,
      data_status: { label: 'last_close', as_of: '2026-01-05T10:00:00+00:00' },
    },
    snapshot: {
      close: 24500.5,
      previous_close: 24400,
      change: 100.5,
      change_pct: 0.41,
      high: 24600,
      low: 24300,
      volume: 500000,
      as_of: '2026-01-05T10:00:00+00:00',
    },
    indicators: {
      trend: { ema_50: 24000, ema_200: 23000 },
      momentum: { rsi_14: 62.3, macd: 45.1, macd_signal: 40 },
      volatility: { bb_upper: 24800, bb_lower: 24000, atr_14: 120 },
      volume: { vwap: 24450 },
      levels: { pivots: { pivot: 24400, r1: 24700, s1: 24100 }, fibonacci: {} },
      signals: { trend_state: 'bullish', momentum_state: 'neutral' },
    },
    disclaimer: 'Analytical information only, not investment advice.',
  };
}

describe('FinancialReportService', () => {
  it('generates an approved report with numbers injected from the engine', async () => {
    const repo = new FakeRepo();
    const service = new FinancialReportService(repo, new MockAiProvider(), new FakeSource(analysis()));

    const result = await service.generateOne('NSE', 'NIFTY50');

    expect(result.created).toBe(true);
    expect(result.status).toBe('approved');
    expect(result.validationIssues).toBeUndefined();

    const draft = repo.drafts[0];
    expect(draft.isMock).toBe(true);
    expect(draft.validationPassed).toBe(true);
    // The engine's numbers appear in the body; the model never wrote them.
    expect(draft.body).toContain('24,500.5');
    expect(draft.body).toContain('bullish');
  });

  it('routes a report to review when the model injects a number', async () => {
    class BadProvider extends MockAiProvider {
      async writeFinancialReport(fs: FinancialFactsheet): Promise<FinancialReportResponse> {
        const base = await super.writeFinancialReport(fs);
        base.report.narrative += ' The index reached 24500 at the close.';
        return base;
      }
    }

    const repo = new FakeRepo();
    const service = new FinancialReportService(repo, new BadProvider(), new FakeSource(analysis()));

    const result = await service.generateOne('NSE', 'NIFTY50');
    expect(result.status).toBe('in_review');
    expect(result.validationIssues?.some((i) => i.key === 'contains_numbers')).toBe(true);
    expect(repo.drafts[0].validationPassed).toBe(false);
  });
});
