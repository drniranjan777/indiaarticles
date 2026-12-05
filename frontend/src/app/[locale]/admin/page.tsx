'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminChrome } from '@/components/admin/AdminChrome';
import { AdminIcon } from '@/components/admin/AdminIcon';
import { LineChart, Donut, Gauge, Sparkline } from '@/components/admin/charts';
import { Thumb } from '@/components/home/ui';
import { useAuth } from '@/lib/auth';
import { categoryColor } from '@/lib/categories';
import { shortDate, clockTime } from '@/lib/format';
import type { DashboardData } from '@/lib/admin-types';

interface MarketRow {
  exchange: string;
  symbol: string;
  currency: string;
  close: number;
  change: number;
  change_pct: number;
  as_of: string;
  data_status: string;
  is_mock: boolean;
}
interface MarketOverview {
  regions: Record<string, MarketRow[]>;
  disclaimer: string;
}

const DONUT_COLORS = ['#2563eb', '#4f46e5', '#ea580c', '#c026d3', '#94a3b8'];
const REGION_ORDER = ['india', 'us', 'europe', 'asia', 'global'];

/* ------------------------------- primitives ------------------------------- */
function Panel({
  title,
  action,
  children,
  className = '',
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-4 ${className}`}>
      {title && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function StatCard({
  icon,
  tint,
  label,
  value,
  sub,
  subColor = 'text-green-600',
}: {
  icon: string;
  tint: string;
  label: string;
  value: string;
  sub: string;
  subColor?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg text-white" style={{ backgroundColor: tint }}>
          <AdminIcon name={icon} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-0.5 text-2xl font-bold text-slate-900">{value}</p>
          <p className={`mt-0.5 text-xs font-medium ${subColor}`}>{sub}</p>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- market --------------------------------- */
function MarketMini({ overview }: { overview: MarketOverview | null }) {
  const regions = overview?.regions ?? {};
  const present = REGION_ORDER.filter((k) => (regions[k]?.length ?? 0) > 0);
  const tabs = present.length ? present : ['india'];
  const [active, setActive] = useState(tabs[0]);
  const rows = regions[active] ?? [];

  return (
    <div>
      <div className="mb-2 flex gap-1 text-xs">
        {tabs.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setActive(k)}
            className={`rounded px-2 py-1 font-semibold capitalize ${
              active === k ? 'bg-crimson text-white' : 'bg-gray-100 text-slate-500 hover:text-slate-800'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">Market data unavailable</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {rows.slice(0, 4).map((r) => {
            const up = r.change >= 0;
            return (
              <li key={`${r.exchange}-${r.symbol}`} className="flex items-center justify-between py-1.5 text-sm">
                <span className="font-semibold text-slate-700">{r.symbol}</span>
                <span className="flex items-center gap-2">
                  <span className="tabular-nums text-slate-900">{r.close.toLocaleString()}</span>
                  <span className={`text-xs tabular-nums ${up ? 'text-green-600' : 'text-red-600'}`}>
                    {up ? '▲ +' : '▼ '}
                    {r.change.toFixed(2)} ({up ? '+' : ''}
                    {r.change_pct.toFixed(2)}%)
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {rows.length > 0 && <Sparkline color={rows[0].change >= 0 ? '#16a34a' : '#dc2626'} className="mt-1 h-10 w-full" />}
      {rows.some((r) => r.is_mock) && (
        <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Demo data</span>
      )}
    </div>
  );
}

/* ------------------------------- stock tabs ------------------------------- */
function StockHighlights({ overview }: { overview: MarketOverview | null }) {
  const india = overview?.regions?.india ?? [];
  const list = india.length ? india : [];
  const [idx, setIdx] = useState(0);
  const r = list[idx];
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1 text-xs">
        {list.slice(0, 4).map((row, i) => (
          <button
            key={row.symbol}
            type="button"
            onClick={() => setIdx(i)}
            className={`rounded px-2 py-1 font-semibold ${idx === i ? 'bg-crimson text-white' : 'bg-gray-100 text-slate-500'}`}
          >
            {row.symbol}
          </button>
        ))}
        {list.length === 0 && <span className="text-slate-400">No market data</span>}
      </div>
      {r ? (
        <div className="flex items-end gap-4">
          <div>
            <p className="text-3xl font-bold tabular-nums text-slate-900">{r.close.toLocaleString()}</p>
            <p className={`text-sm font-semibold tabular-nums ${r.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {r.change >= 0 ? '▲ +' : '▼ '}
              {r.change.toFixed(2)} ({r.change >= 0 ? '+' : ''}
              {r.change_pct.toFixed(2)}%)
            </p>
            <span className="mt-1 inline-block rounded bg-gray-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              {r.is_mock ? 'Demo · Market Closed' : r.data_status}
            </span>
          </div>
          <div className="flex-1">
            <Sparkline color={r.change >= 0 ? '#16a34a' : '#dc2626'} className="h-16 w-full" />
          </div>
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-slate-400">Market highlights appear when the financial engine is connected.</p>
      )}
    </div>
  );
}

/* ------------------------------- dashboard ------------------------------- */
function DashboardInner() {
  const { authFetch } = useAuth();
  const params = useParams();
  const locale = String(params.locale ?? 'en');
  const [data, setData] = useState<DashboardData | null>(null);
  const [market, setMarket] = useState<MarketOverview | null>(null);
  const [health, setHealth] = useState<{ database?: string } | null>(null);
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [d, m, h] = await Promise.all([
        authFetch('/analytics/dashboard'),
        authFetch('/markets/overview'),
        authFetch('/health'),
      ]);
      setApiOk(d.ok);
      if (d.ok) setData(await d.json());
      else if (d.status === 403) setError('Your role cannot view the dashboard.');
      else setError(`Could not load dashboard (${d.status}).`);
      if (m.ok) setMarket(await m.json());
      if (h.ok) {
        const hj = await h.json();
        setHealth(hj.checks ?? null);
      }
    } catch {
      setApiOk(false);
      setError('Could not reach the API. Start the backend to see live metrics.');
    }
  }, [authFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  const s = data?.stats;
  const base = `/${locale}/admin`;

  // Category donut: top 4 + Others.
  const catPerf = data?.categoryPerformance ?? [];
  const totalCat = catPerf.reduce((a, c) => a + c.count, 0);
  const top = catPerf.slice(0, 4);
  const othersCount = catPerf.slice(4).reduce((a, c) => a + c.count, 0);
  const donutSegs = [
    ...top.map((c, i) => ({ label: c.name, value: c.count, color: categoryColor(c.slug) || DONUT_COLORS[i] })),
    ...(othersCount > 0 ? [{ label: 'Others', value: othersCount, color: '#94a3b8' }] : []),
  ];

  // Traffic: not tracked → labelled sample series (never presented as real).
  const trafficLabels = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return shortDate(d.toISOString()).replace(/,.*/, '');
  });
  const samplePV = [92, 138, 118, 146, 131, 172, 186].map((v) => v * 1000);
  const sampleVis = [60, 102, 88, 99, 100, 138, 150].map((v) => v * 1000);

  // System health gauges from real signals.
  const dbUp = health?.database === 'up';
  const gauges = [
    { label: 'API Health', value: apiOk ? 100 : 0, color: apiOk ? '#16a34a' : '#dc2626' },
    { label: 'Database', value: dbUp ? 100 : 0, color: dbUp ? '#16a34a' : '#dc2626' },
    { label: 'Queue', value: s ? (s.failedJobsToday === 0 ? 100 : Math.max(0, 100 - s.failedJobsToday * 10)) : 0, color: '#2563eb' },
    {
      label: 'AI Services',
      value: s && s.aiRunsToday.total > 0 ? Math.round((s.aiRunsToday.done / s.aiRunsToday.total) * 100) : apiOk ? 100 : 0,
      color: '#4f46e5',
    },
  ];

  const quickActions = [
    { icon: 'article', label: 'Create Article', href: `${base}/newsroom`, primary: true },
    { icon: 'analytics', label: 'View Analytics', href: `${base}/analytics` },
    { icon: 'category', label: 'Manage Categories', href: `${base}/soon?m=Category%20Management` },
    { icon: 'newsroom', label: 'Configure AI', href: `${base}/ai` },
    { icon: 'scheduler', label: 'Manage Schedule', href: `${base}/automation` },
    { icon: 'media', label: 'Upload Media', href: `${base}/soon?m=Media%20Library` },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Overview of your India Articles platform</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-slate-600">
          <AdminIcon name="calendar" className="h-4 w-4 text-slate-400" />
          {data ? `Updated ${clockTime(data.generatedAt)} IST` : 'Loading…'}
        </span>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>
      )}

      {/* Stat cards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon="article" tint="#2563eb" label="Total Articles" value={`${s?.totalArticles ?? '—'}`} sub={`${s?.publishedArticles ?? 0} published`} subColor="text-slate-400" />
        <StatCard icon="seo" tint="#16a34a" label="Page Views" value={data?.pageViews != null ? `${data.pageViews}` : '—'} sub="Not tracked yet" subColor="text-slate-400" />
        <StatCard icon="category" tint="#7c3aed" label="Active Categories" value={`${s?.activeCategories ?? '—'}`} sub="Live" subColor="text-slate-400" />
        <StatCard icon="newsroom" tint="#0891b2" label="AI Runs Today" value={s ? `${s.aiRunsToday.done}/${s.aiRunsToday.total}` : '—'} sub={s && s.aiRunsToday.total > 0 ? 'Running' : 'Idle'} subColor="text-green-600" />
        <StatCard icon="bolt" tint="#f59e0b" label="Failed Jobs" value={`${s?.failedJobsToday ?? '—'}`} sub={s && s.failedJobsToday === 0 ? '✓ All good' : 'Needs attention'} subColor={s && s.failedJobsToday === 0 ? 'text-green-600' : 'text-red-600'} />
      </div>

      {/* Row A */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel
          className="lg:col-span-5"
          title="Traffic Overview"
          action={<span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Sample</span>}
        >
          <div className="mb-2 flex gap-4 text-xs">
            <span className="flex items-center gap-1 text-slate-500"><span className="h-2 w-2 rounded-full bg-blue-600" /> Page Views</span>
            <span className="flex items-center gap-1 text-slate-500"><span className="h-2 w-2 rounded-full bg-crimson" /> Visitors</span>
          </div>
          <LineChart
            labels={trafficLabels}
            series={[
              { label: 'Page Views', color: '#2563eb', data: samplePV },
              { label: 'Visitors', color: '#c8102e', data: sampleVis },
            ]}
          />
          <p className="mt-1 text-[11px] text-slate-400">Illustrative — site analytics tracking is not yet configured.</p>
        </Panel>

        <Panel className="lg:col-span-4" title="Market Overview" action={<Link href={`/${locale}/markets`} className="text-xs font-semibold text-crimson">View All →</Link>}>
          <MarketMini overview={market} />
        </Panel>

        <Panel className="lg:col-span-3" title="AI Newsroom Status" action={<Link href={`${base}/newsroom`} className="text-xs font-semibold text-crimson">Details →</Link>}>
          {data && data.agentStatus.length > 0 ? (
            <ul className="space-y-2">
              {data.agentStatus.map((a) => {
                const ok = a.status === 'succeeded';
                const failed = a.status === 'failed';
                return (
                  <li key={a.key} className="flex items-center gap-2 text-xs">
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full text-white ${ok ? 'bg-green-500' : failed ? 'bg-red-500' : 'bg-gray-300'}`}>
                      {ok ? '✓' : failed ? '!' : '•'}
                    </span>
                    <span className="flex-1 font-medium text-slate-700">{a.name}</span>
                    <span className="text-right text-[10px] text-slate-400">
                      {a.finishedAt ? clockTime(a.finishedAt) : a.status}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-4 text-center text-xs text-slate-400">No agent runs yet.</p>
          )}
        </Panel>
      </div>

      {/* Row B */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel className="lg:col-span-5" title="Latest Articles" action={<Link href={`${base}/newsroom`} className="text-xs font-semibold text-crimson">View All →</Link>}>
          {data && data.recentArticles.length > 0 ? (
            <ul className="space-y-3">
              {data.recentArticles.map((a) => (
                <li key={a.slug} className="flex gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded">
                    <Thumb imageUrl={a.imageUrl} slug={a.categorySlug} alt={a.headline} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-slate-800">{a.headline}</p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                      <span className="rounded px-1.5 py-0.5 font-semibold text-white" style={{ backgroundColor: categoryColor(a.categorySlug) }}>{a.category}</span>
                      {a.readingTime && <span>{a.readingTime} min read</span>}
                      {a.isMock && <span className="rounded bg-amber-100 px-1 font-semibold text-amber-700">Sample</span>}
                    </div>
                  </div>
                  <span className="shrink-0 text-right text-[11px] text-slate-400">
                    {shortDate(a.publishedAt)}
                    <span className="block capitalize">{a.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-slate-400">No articles yet. Run a newsroom cycle to generate drafts.</p>
          )}
        </Panel>

        <Panel className="lg:col-span-4" title="Category Performance">
          {donutSegs.length > 0 ? (
            <div className="flex items-center gap-4">
              <Donut segments={donutSegs} centerValue={`${totalCat}`} centerLabel="Articles" />
              <ul className="flex-1 space-y-1.5 text-xs">
                {donutSegs.map((seg) => (
                  <li key={seg.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                      {seg.label}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {totalCat > 0 ? Math.round((seg.value / totalCat) * 100) : 0}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">No category data yet.</p>
          )}
        </Panel>

        <Panel className="lg:col-span-3" title="Quick Actions">
          <div className="space-y-2">
            {quickActions.map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
                  a.primary ? 'border-crimson bg-crimson/5 text-crimson' : 'border-gray-200 text-slate-600 hover:bg-gray-50'
                }`}
              >
                <AdminIcon name={a.icon} className="h-4 w-4" />
                {a.label}
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      {/* Row C */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Panel className="lg:col-span-5" title="Stock Market Highlights" action={<Link href={`${base}/financial`} className="text-xs font-semibold text-crimson">View Market →</Link>}>
          <StockHighlights overview={market} />
        </Panel>

        <Panel className="lg:col-span-4" title="System Health" action={<Link href={`${base}/soon?m=System%20Logs`} className="text-xs font-semibold text-crimson">View Logs →</Link>}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {gauges.map((g) => (
              <Gauge key={g.label} value={g.value} label={g.label} color={g.color} />
            ))}
          </div>
        </Panel>

        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-ink via-slate-800 to-crimson-dark p-5 text-white lg:col-span-3">
          <p className="text-lg font-extrabold">India Articles</p>
          <p className="text-sm font-semibold text-white/90">Global News. Financial Intelligence.</p>
          <p className="mt-2 text-xs text-white/70">Stay informed with the latest news, market insights and expert analysis.</p>
          <Link href={`/${locale}`} className="mt-3 inline-block rounded bg-crimson px-3 py-1.5 text-xs font-semibold hover:bg-crimson-light">
            View Website →
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4 text-xs text-slate-400">
        <span>© {new Date().getFullYear()} India Articles. All rights reserved.</span>
        <div className="flex gap-4">
          <a href="#" className="hover:text-crimson">About Us</a>
          <a href="#" className="hover:text-crimson">Privacy Policy</a>
          <a href="#" className="hover:text-crimson">Terms &amp; Conditions</a>
          <a href="#" className="hover:text-crimson">Contact Us</a>
        </div>
        <span>Made with <span className="text-crimson">♥</span> for a Better Informed India</span>
      </footer>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminChrome>
      <DashboardInner />
    </AdminChrome>
  );
}
