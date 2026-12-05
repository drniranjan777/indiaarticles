'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { MarketOverview, PublishedListItem } from '@/lib/public-api';

function findNifty(overview: MarketOverview) {
  const rows = Object.values(overview.regions).flat();
  return (
    rows.find((r) => /nifty\s*50/i.test(r.symbol)) ??
    rows.find((r) => /nifty/i.test(r.symbol)) ??
    rows.find((r) => /sensex/i.test(r.symbol)) ??
    null
  );
}

function Spark({ up }: { up: boolean }) {
  const color = up ? '#16a34a' : '#dc2626';
  return (
    <svg viewBox="0 0 320 90" className="h-24 w-full" preserveAspectRatio="none" aria-hidden>
      <path
        d="M0,70 L40,60 L80,65 L120,45 L160,50 L200,30 L240,38 L280,18 L320,12"
        fill="none"
        stroke={color}
        strokeWidth="2.5"
      />
    </svg>
  );
}

export function AnalysisSection({
  locale,
  overview,
  item,
  labels,
}: {
  locale: string;
  overview: MarketOverview;
  item: PublishedListItem | null;
  labels: {
    title: string;
    tabs: string[];
    marketClosed: string;
    supportResistance: string;
    readMore: string;
  };
}) {
  const [tab, setTab] = useState(0);
  const nifty = findNifty(overview);
  const up = (nifty?.change ?? 0) >= 0;

  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center border-b-2 border-ink">
        <h2 className="inline-block bg-ink px-3 py-1.5 text-sm font-bold uppercase tracking-wide text-white">
          {labels.title}
        </h2>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white">
        {/* Tabs */}
        <div className="flex gap-4 border-b border-gray-200 px-4 pt-3 text-sm">
          {labels.tabs.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setTab(i)}
              className={`-mb-px border-b-2 pb-2 font-semibold ${
                tab === i ? 'border-crimson text-crimson' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid gap-5 p-4 md:grid-cols-2">
          {/* Index snapshot */}
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-700">{nifty ? nifty.symbol : 'Nifty 50'}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">
              {nifty ? nifty.close.toLocaleString() : '—'}
            </p>
            {nifty && (
              <p className={`text-sm font-semibold tabular-nums ${up ? 'text-green-600' : 'text-red-600'}`}>
                {up ? '▲ +' : '▼ '}
                {nifty.change.toFixed(2)} ({up ? '+' : ''}
                {nifty.change_pct.toFixed(2)}%)
              </p>
            )}
            <Spark up={up} />
            <span className="inline-block rounded bg-gray-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              {nifty?.is_mock || !nifty ? labels.marketClosed : nifty.data_status}
            </span>
          </div>

          {/* Featured analysis */}
          <div>
            {item ? (
              <>
                <Link href={`/${locale}/article/${item.slug}`}>
                  <h3 className="font-serif text-lg font-bold leading-snug text-slate-900 hover:text-crimson">
                    {item.headline}
                  </h3>
                </Link>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600">
                  {item.summary ?? labels.supportResistance}
                </p>
                <Link
                  href={`/${locale}/article/${item.slug}`}
                  className="mt-3 inline-block rounded bg-crimson px-3 py-1.5 text-xs font-semibold text-white hover:bg-crimson-light"
                >
                  {labels.readMore}
                </Link>
              </>
            ) : (
              <div className="space-y-2">
                <div className="h-4 w-3/4 rounded bg-gray-100" />
                <div className="h-3 w-full rounded bg-gray-100" />
                <div className="h-3 w-5/6 rounded bg-gray-100" />
                <p className="pt-2 text-xs text-slate-400">{labels.supportResistance}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
