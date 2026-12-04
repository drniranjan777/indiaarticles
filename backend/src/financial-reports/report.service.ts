import { AiProvider } from '../newsroom/provider/ai-provider';
import { FinancialReportAgent } from './report.agent';
import { FinancialValidationIssue, FinancialValidationService } from './validation.service';
import { AnalysisResponse, buildFactsheet } from './factsheet';
import { FinancialDataSource } from './data-source';
import { FinancialReportRepository } from './repository/financial-report.repository';
import { FinancialFactsheet } from '../newsroom/provider/ai-provider';
import { FinancialReportDraft } from '../newsroom/schemas';

export interface Instrument {
  exchange: string;
  symbol: string;
}

export interface ReportResult {
  exchange: string;
  symbol: string;
  created: boolean;
  articleId?: string;
  status?: 'approved' | 'in_review';
  reason?: string;
  validationIssues?: FinancialValidationIssue[];
}

export const DEFAULT_INSTRUMENTS: Instrument[] = [
  { exchange: 'NSE', symbol: 'NIFTY50' },
  { exchange: 'NSE', symbol: 'BANKNIFTY' },
  { exchange: 'BSE', symbol: 'SENSEX' },
  { exchange: 'NASDAQ', symbol: 'IXIC' },
  { exchange: 'NYSE', symbol: 'DJI' },
];

/**
 * Financial Report Agent + Validation Agent orchestration. The model writes only
 * the qualitative narrative; every number is injected from the deterministic
 * engine, and the validation agent blocks a report that invents figures (routed
 * to human review instead of publishing).
 */
export class FinancialReportService {
  private readonly agent = new FinancialReportAgent();
  private readonly validator = new FinancialValidationService();

  constructor(
    private readonly repo: FinancialReportRepository,
    private readonly provider: AiProvider,
    private readonly dataSource: FinancialDataSource,
  ) {}

  private fmt(n: number | null | undefined): string {
    return n === null || n === undefined
      ? 'n/a'
      : Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  private renderBody(
    report: FinancialReportDraft,
    fs: FinancialFactsheet,
    analysis: AnalysisResponse,
  ): string {
    const vol = analysis.indicators.volatility;
    const vw = analysis.indicators.volume;
    const piv = analysis.indicators.levels.pivots;
    return [
      report.narrative,
      '',
      `Market snapshot — ${fs.exchange}:${fs.symbol} (${fs.currency}, ${fs.timeframe})`,
      `Data as of ${fs.asOf} · status: ${fs.dataStatus} · source: ${fs.provider}${fs.isMock ? ' (mock)' : ''}`,
      '',
      `- Close: ${this.fmt(fs.close)} (${this.fmt(fs.changePct)}%)`,
      `- Trend: ${fs.trendState}; Momentum: ${fs.momentumState}`,
      `- RSI(14): ${this.fmt(fs.rsi)}; MACD: ${this.fmt(fs.macd)}`,
      `- EMA50: ${this.fmt(fs.ema50)}; EMA200: ${this.fmt(fs.ema200)}`,
      `- Bollinger: ${this.fmt(vol.bb_lower)}–${this.fmt(vol.bb_upper)}; ATR(14): ${this.fmt(vol.atr_14)}; VWAP: ${this.fmt(vw.vwap)}`,
      `- Pivot: ${this.fmt(piv.pivot)} (R1 ${this.fmt(piv.r1)} / S1 ${this.fmt(piv.s1)})`,
      '',
      analysis.disclaimer,
    ].join('\n');
  }

  async generateOne(exchange: string, symbol: string, timeframe = '1d'): Promise<ReportResult> {
    let analysis: AnalysisResponse;
    try {
      analysis = await this.dataSource.getAnalysis(exchange, symbol, timeframe);
    } catch (err) {
      return { exchange, symbol, created: false, reason: `data source error: ${(err as Error).message}` };
    }

    const fs = buildFactsheet(analysis);
    const { report } = await this.agent.run(fs, this.provider);
    const validation = this.validator.validate(report, fs);
    const status: 'approved' | 'in_review' = validation.valid ? 'approved' : 'in_review';
    const body = this.renderBody(report, fs, analysis);

    const articleId = await this.repo.createReportDraft({
      exchange,
      symbol,
      isMock: fs.isMock,
      status,
      headline: report.headline,
      summary: report.summary,
      body,
      keyPoints: [`Trend: ${fs.trendState}`, `Momentum: ${fs.momentumState}`],
      provider: fs.provider,
      validationPassed: validation.valid,
      validationIssues: validation.issues,
      snapshot: { report, factsheet: fs, analysis },
    });

    return {
      exchange,
      symbol,
      created: true,
      articleId,
      status,
      validationIssues: validation.valid ? undefined : validation.issues,
    };
  }

  async generate(
    instruments: Instrument[] = DEFAULT_INSTRUMENTS,
    timeframe = '1d',
  ): Promise<ReportResult[]> {
    const results: ReportResult[] = [];
    for (const instrument of instruments) {
      results.push(await this.generateOne(instrument.exchange, instrument.symbol, timeframe));
    }
    return results;
  }
}
