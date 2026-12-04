import { FinancialFactsheet } from '../newsroom/provider/ai-provider';

/** Shape of the financial engine's /analysis response (fields we consume). */
export interface AnalysisResponse {
  instrument: { exchange: string; symbol: string; currency: string; timeframe: string };
  provenance: {
    provider: string;
    is_mock: boolean;
    data_status: { label: string; as_of?: string };
  };
  snapshot: {
    close: number;
    previous_close: number;
    change: number;
    change_pct: number;
    high: number;
    low: number;
    volume: number;
    as_of: string;
  };
  indicators: {
    trend: Record<string, number | null>;
    momentum: { rsi_14: number | null; macd: number | null; macd_signal: number | null };
    volatility: { bb_upper: number | null; bb_lower: number | null; atr_14: number | null };
    volume: { vwap: number | null };
    levels: { pivots: Record<string, number>; fibonacci: Record<string, number> };
    signals: { trend_state: string; momentum_state: string };
  };
  disclaimer: string;
}

export function buildFactsheet(a: AnalysisResponse): FinancialFactsheet {
  return {
    exchange: a.instrument.exchange,
    symbol: a.instrument.symbol,
    currency: a.instrument.currency,
    timeframe: a.instrument.timeframe,
    asOf: a.snapshot.as_of ?? a.provenance.data_status.as_of ?? '',
    dataStatus: a.provenance.data_status.label,
    provider: a.provenance.provider,
    isMock: a.provenance.is_mock,
    close: a.snapshot.close,
    change: a.snapshot.change,
    changePct: a.snapshot.change_pct,
    trendState: a.indicators.signals.trend_state,
    momentumState: a.indicators.signals.momentum_state,
    rsi: a.indicators.momentum.rsi_14,
    macd: a.indicators.momentum.macd,
    ema50: a.indicators.trend.ema_50,
    ema200: a.indicators.trend.ema_200,
  };
}
