'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { Badge, Button, EmptyState, Notice, PageHeader, Panel, Select } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth';

interface Instrument {
  exchange: string;
  symbol: string;
  currency: string;
}
interface Analysis {
  instrument: { exchange: string; symbol: string; currency: string; timeframe: string };
  provenance: { provider: string; is_mock: boolean; data_status: string; last_completed_session: string | null };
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
    data_points: number;
    trend: Record<string, number | null>;
    momentum: Record<string, number | null>;
    volatility: Record<string, number | null>;
    volume: Record<string, number | null>;
    levels: { pivots: Record<string, number | null>; fibonacci: Record<string, number | null> };
    signals: { trend_state: string; momentum_state: string };
  };
  disclaimer: string;
}

const TIMEFRAMES = ['1d', '1wk', '1mo'];
const fmt = (n: number | null | undefined, d = 2) =>
  n === null || n === undefined ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: d });

function TechnicalInner() {
  const { authFetch } = useAuth();
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [timeframe, setTimeframe] = useState('1d');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [engineDown, setEngineDown] = useState(false);

  // Load the instrument universe from the market overview.
  useEffect(() => {
    void authFetch('/markets/overview')
      .then(async (r) => {
        if (!r.ok) {
          setEngineDown(true);
          return;
        }
        const data = await r.json();
        const list: Instrument[] = [];
        for (const region of Object.values(data.regions ?? {}) as Instrument[][]) {
          for (const row of region) list.push({ exchange: row.exchange, symbol: row.symbol, currency: row.currency });
        }
        setInstruments(list);
        if (list.length) setSelected(`${list[0].exchange}:${list[0].symbol}`);
      })
      .catch(() => setEngineDown(true));
  }, [authFetch]);

  const run = useCallback(async () => {
    if (!selected) return;
    const [exchange, symbol] = selected.split(':');
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(
        `/markets/${encodeURIComponent(exchange)}/${encodeURIComponent(symbol)}/analysis?timeframe=${timeframe}`,
      );
      if (res.ok) setAnalysis(await res.json());
      else if (res.status === 502) setError('The financial engine is offline. Start it on :8000 to run analysis.');
      else setError(`Analysis failed (${res.status}).`);
    } catch {
      setError('Could not reach the API.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, selected, timeframe]);

  const s = analysis?.snapshot;
  const ind = analysis?.indicators;
  const up = (s?.change ?? 0) >= 0;

  return (
    <div>
      <PageHeader title="Technical Analysis" subtitle="Deterministic indicators from the financial engine" />
      <Notice kind="info">
        All figures are computed deterministically by the financial engine from licensed/market data — never
        estimated by an LLM.
      </Notice>
      {engineDown && <Notice kind="error">The financial engine is not reachable. Start it on :8000 to use this module.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <Panel className="mb-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Instrument</span>
            <Select value={selected} onChange={(e) => setSelected(e.target.value)} disabled={!instruments.length}>
              {!instruments.length && <option value="">No instruments available</option>}
              {instruments.map((i) => (
                <option key={`${i.exchange}:${i.symbol}`} value={`${i.exchange}:${i.symbol}`}>
                  {i.symbol} ({i.exchange})
                </option>
              ))}
            </Select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-600">Timeframe</span>
            <Select value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
              {TIMEFRAMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </label>
          <Button onClick={() => void run()} disabled={loading || !selected}>
            {loading ? 'Analyzing…' : 'Run Analysis'}
          </Button>
        </div>
      </Panel>

      {!analysis && !error && <EmptyState icon="technical" message="Pick an instrument and run an analysis." />}

      {analysis && s && ind && (
        <div className="space-y-5">
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-slate-900">
                  {analysis.instrument.symbol}{' '}
                  <span className="text-sm font-normal text-slate-400">{analysis.instrument.exchange}</span>
                </p>
                <p className="text-3xl font-bold tabular-nums text-slate-900">
                  {fmt(s.close)} <span className="text-sm font-medium text-slate-400">{analysis.instrument.currency}</span>
                </p>
                <p className={`text-sm font-semibold tabular-nums ${up ? 'text-green-600' : 'text-red-600'}`}>
                  {up ? '▲ +' : '▼ '}
                  {fmt(s.change)} ({up ? '+' : ''}
                  {fmt(s.change_pct)}%)
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge color={analysis.provenance.is_mock ? 'amber' : 'green'}>
                  {analysis.provenance.is_mock ? 'Demo data' : analysis.provenance.data_status}
                </Badge>
                <span className="text-[11px] text-slate-400">{ind.data_points} data points</span>
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <SignalChip label="Trend" value={ind.signals.trend_state} />
              <SignalChip label="Momentum" value={ind.signals.momentum_state} />
            </div>
          </Panel>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <IndicatorPanel title="Momentum" rows={[
              ['RSI (14)', fmt(ind.momentum.rsi_14)],
              ['MACD', fmt(ind.momentum.macd, 3)],
              ['MACD signal', fmt(ind.momentum.macd_signal, 3)],
              ['MACD histogram', fmt(ind.momentum.macd_histogram, 3)],
            ]} />
            <IndicatorPanel title="Trend (EMA / SMA)" rows={[
              ['EMA 9', fmt(ind.trend.ema_9)],
              ['EMA 21', fmt(ind.trend.ema_21)],
              ['EMA 50', fmt(ind.trend.ema_50)],
              ['EMA 200', fmt(ind.trend.ema_200)],
              ['SMA 50', fmt(ind.trend.sma_50)],
              ['SMA 200', fmt(ind.trend.sma_200)],
            ]} />
            <IndicatorPanel title="Volatility & Volume" rows={[
              ['Bollinger upper', fmt(ind.volatility.bb_upper)],
              ['Bollinger middle', fmt(ind.volatility.bb_middle)],
              ['Bollinger lower', fmt(ind.volatility.bb_lower)],
              ['ATR (14)', fmt(ind.volatility.atr_14)],
              ['VWAP', fmt(ind.volume.vwap)],
            ]} />
            <IndicatorPanel title="Pivot levels" rows={Object.entries(ind.levels.pivots).map(([k, v]) => [k.toUpperCase(), fmt(v)])} />
            <IndicatorPanel title="Fibonacci" rows={Object.entries(ind.levels.fibonacci).map(([k, v]) => [k, fmt(v)])} />
            <IndicatorPanel title="Session" rows={[
              ['Day high', fmt(s.high)],
              ['Day low', fmt(s.low)],
              ['Previous close', fmt(s.previous_close)],
              ['Volume', fmt(s.volume, 0)],
            ]} />
          </div>
          <p className="text-[11px] text-slate-400">{analysis.disclaimer}</p>
        </div>
      )}
    </div>
  );
}

function SignalChip({ label, value }: { label: string; value: string }) {
  const color =
    value === 'bullish' || value === 'oversold'
      ? 'green'
      : value === 'bearish' || value === 'overbought'
        ? 'red'
        : 'gray';
  return (
    <span className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm">
      <span className="text-slate-500">{label}: </span>
      <Badge color={color as 'green' | 'red' | 'gray'}>{value}</Badge>
    </span>
  );
}

function IndicatorPanel({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  return (
    <Panel title={title}>
      <dl className="space-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <dt className="text-slate-500">{k}</dt>
            <dd className="font-semibold tabular-nums text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export default function TechnicalPage() {
  return (
    <AdminChrome>
      <TechnicalInner />
    </AdminChrome>
  );
}
