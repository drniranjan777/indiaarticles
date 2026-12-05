'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { MarketOverview, MarketRow, PublishedListItem } from '@/lib/public-api';
import { clockTime } from '@/lib/format';

const REGION_ORDER = ['india', 'us', 'europe', 'asia', 'global'] as const;

function Spark({ up }: { up: boolean }) {
  const color = up ? '#16a34a' : '#dc2626';
  return (
    <svg viewBox="0 0 300 60" className="h-14 w-full" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0,45 L40,40 L80,43 L120,30 L160,33 L200,20 L240,24 L300,8" fill="none" stroke={color} strokeWidth="2" />
      <path d="M0,45 L40,40 L80,43 L120,30 L160,33 L200,20 L240,24 L300,8 L300,60 L0,60 Z" fill="url(#sg)" />
    </svg>
  );
}

function Rows({ rows, labels }: { rows: MarketRow[]; labels: { unavailable: string } }) {
  if (rows.length === 0) {
    return <p className="px-1 py-6 text-center text-sm text-slate-400">{labels.unavailable}</p>;
  }
  return (
    <ul className="divide-y divide-gray-100">
      {rows.map((r) => {
        const up = r.change >= 0;
        return (
          <li key={`${r.exchange}-${r.symbol}`} className="flex items-center justify-between px-1 py-2">
            <span className="text-sm font-semibold text-slate-800">{r.symbol}</span>
            <span className="text-right">
              <span className="block text-sm font-semibold tabular-nums text-slate-900">
                {r.close.toLocaleString()}
              </span>
              <span className={`block text-xs tabular-nums ${up ? 'text-green-600' : 'text-red-600'}`}>
                {up ? '▲ +' : '▼ '}
                {r.change.toFixed(2)} ({up ? '+' : ''}
                {r.change_pct.toFixed(2)}%)
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function StockWidget({
  locale,
  overview,
  latest,
  labels,
}: {
  locale: string;
  overview: MarketOverview;
  latest: PublishedListItem[];
  labels: {
    title: string;
    latestNews: string;
    viewAll: string;
    demoData: string;
    unavailable: string;
    tabs: Record<string, string>;
  };
}) {
  const present = REGION_ORDER.filter((k) => (overview.regions[k]?.length ?? 0) > 0);
  const tabs = present.length > 0 ? present : (['india'] as string[]);
  const [active, setActive] = useState(tabs[0]);
  const [tf, setTf] = useState('1D');

  const rows = overview.regions[active] ?? [];
  const anyMock = rows.some((r) => r.is_mock);
  const asOf = rows[0]?.as_of;

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      {/* Header */}
      <div className="flex items-center justify-between bg-ink px-3 py-2 text-white">
        <span className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide">
          <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" /> {labels.title}
        </span>
      </div>

      {/* Region tabs */}
      <div className="flex border-b border-gray-200 text-xs">
        {(tabs as string[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setActive(k)}
            className={`flex-1 px-2 py-1.5 font-semibold capitalize ${
              active === k ? 'border-b-2 border-crimson text-crimson' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {labels.tabs[k] ?? k}
          </button>
        ))}
      </div>

      <div className="px-3 pt-2">
        <Rows rows={rows} labels={{ unavailable: labels.unavailable }} />
        {rows.length > 0 && <Spark up={rows[0].change >= 0} />}

        <div className="mt-1 flex items-center justify-between">
          <div className="flex gap-1">
            {['1D', '5D', '1M', '6M', '1Y'].map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => setTf(x)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  tf === x ? 'bg-crimson text-white' : 'bg-gray-100 text-slate-500'
                }`}
              >
                {x}
              </button>
            ))}
          </div>
          {(anyMock || rows.length === 0) && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
              {labels.demoData}
            </span>
          )}
        </div>
        {asOf && <p className="mt-1 text-[10px] text-slate-400">As of {clockTime(asOf)} IST</p>}
      </div>

      {/* Latest news */}
      <div className="mt-2 border-t border-gray-200 px-3 py-2">
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">{labels.latestNews}</h3>
          <Link href={`/${locale}`} className="text-[10px] font-semibold text-crimson">
            {labels.viewAll}
          </Link>
        </div>
        {latest.length === 0 ? (
          <p className="py-2 text-xs text-slate-400">—</p>
        ) : (
          <ul className="space-y-2">
            {latest.slice(0, 4).map((a) => (
              <li key={a.slug} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-crimson" />
                <Link
                  href={`/${locale}/article/${a.slug}`}
                  className="line-clamp-2 text-xs text-slate-700 hover:text-crimson"
                >
                  {a.headline}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
