import { fetchMarketOverview, type MarketRow } from '@/lib/public-api';
import { isLocale, type Locale } from '@/lib/i18n';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

const REGION_LABELS: Record<string, string> = {
  india: 'India',
  us: 'United States',
  global: 'Global',
};

function Change({ value, pct }: { value: number; pct: number }) {
  const up = value >= 0;
  return (
    <span className={up ? 'text-green-600' : 'text-red-600'}>
      {up ? '+' : ''}
      {value.toFixed(2)} ({up ? '+' : ''}
      {pct.toFixed(2)}%)
    </span>
  );
}

function RegionTable({ title, rows }: { title: string; rows: MarketRow[] }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500 dark:bg-gray-900">
            <tr>
              <th className="px-3 py-2 font-medium">Index</th>
              <th className="px-3 py-2 font-medium">Close</th>
              <th className="px-3 py-2 font-medium">Change</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {rows.map((r) => (
              <tr key={`${r.exchange}-${r.symbol}`}>
                <td className="px-3 py-2 font-medium">
                  {r.symbol}
                  <span className="ml-2 text-xs text-gray-400">{r.exchange}</span>
                </td>
                <td className="px-3 py-2">
                  {r.close.toLocaleString()} <span className="text-xs text-gray-400">{r.currency}</span>
                </td>
                <td className="px-3 py-2">
                  <Change value={r.change} pct={r.change_pct} />
                </td>
                <td className="px-3 py-2">
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {r.data_status}
                    {r.is_mock ? ' · mock' : ''}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function MarketsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const overview = await fetchMarketOverview();
  const regions = Object.entries(overview.regions);

  return (
    <>
      <SiteHeader locale={locale} />
      <main id="main" className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Markets</h1>

        {regions.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700">
            Market data is unavailable right now. The financial engine may be offline, or a
            licensed data provider is pending configuration.
          </p>
        ) : (
          regions.map(([region, rows]) => (
            <RegionTable key={region} title={REGION_LABELS[region] ?? region} rows={rows} />
          ))
        )}

        {overview.disclaimer && (
          <p className="mt-6 text-xs text-gray-400">{overview.disclaimer}</p>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
