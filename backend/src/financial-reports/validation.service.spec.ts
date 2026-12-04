import { FinancialValidationService } from './validation.service';
import { FinancialFactsheet } from '../newsroom/provider/ai-provider';
import { FinancialReportDraft } from '../newsroom/schemas';

const validator = new FinancialValidationService();

function factsheet(overrides: Partial<FinancialFactsheet> = {}): FinancialFactsheet {
  return {
    exchange: 'NSE',
    symbol: 'NIFTY50',
    currency: 'INR',
    timeframe: '1d',
    asOf: '2026-01-05T10:00:00+00:00',
    dataStatus: 'last_close',
    provider: 'mock',
    isMock: true,
    close: 24500,
    change: 100,
    changePct: 0.41,
    trendState: 'bullish',
    momentumState: 'neutral',
    rsi: 62,
    macd: 45,
    ema50: 24000,
    ema200: 23000,
    ...overrides,
  };
}

const CLEAN: FinancialReportDraft = {
  headline: 'NIFTY50: bullish trend as the index closes higher',
  summary: 'NIFTY50 on NSE is in an uptrend with neutral momentum.',
  narrative: 'The index extended its uptrend; momentum is neutral near the pivot.',
};

describe('FinancialValidationService', () => {
  it('passes a numeric-free qualitative report', () => {
    expect(validator.validate(CLEAN, factsheet()).valid).toBe(true);
  });

  it('ignores digits that are part of the symbol', () => {
    const report = { ...CLEAN, headline: 'NIFTY50 holds its uptrend' };
    expect(validator.validate(report, factsheet()).valid).toBe(true);
  });

  it('fails when the narrative introduces a number', () => {
    const report = { ...CLEAN, narrative: 'The index closed at 24500 today.' };
    const result = validator.validate(report, factsheet());
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.key === 'contains_numbers')).toBe(true);
  });

  it('fails when provenance is incomplete', () => {
    const result = validator.validate(CLEAN, factsheet({ asOf: '' }));
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.key === 'missing_provenance')).toBe(true);
  });

  it('fails when mock data is labelled live', () => {
    const result = validator.validate(CLEAN, factsheet({ isMock: true, dataStatus: 'live' }));
    expect(result.issues.some((i) => i.key === 'mislabel')).toBe(true);
  });
});
