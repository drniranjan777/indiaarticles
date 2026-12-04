'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { getDictionary, isLocale, type Locale } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export function AdminChrome({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const rawLocale = String(params.locale ?? 'en');
  const locale: Locale = isLocale(rawLocale) ? rawLocale : 'en';
  const t = getDictionary(locale);
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/${locale}/admin/login`);
    }
  }, [loading, user, locale, router]);

  if (loading) {
    return <div className="p-6 text-sm text-gray-500">Loading…</div>;
  }
  if (!user) {
    return null;
  }

  const nav = [
    { href: ``, label: t.admin.dashboard },
    { href: `/newsroom`, label: t.admin.newsroom },
    { href: `/automation`, label: t.admin.automation },
    { href: `/financial`, label: t.admin.financial },
    { href: `/analytics`, label: t.admin.seo },
    { href: `/ai`, label: t.admin.ai },
  ];

  const base = `/${locale}/admin`;

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900">
        <Link href={`/${locale}`} className="mb-6 block text-lg font-bold">
          {t.siteName}
        </Link>
        <p className="mb-4 text-xs uppercase tracking-wide text-gray-400">{t.admin.title}</p>
        <nav className="space-y-1 text-sm">
          {nav.map((item) => {
            const href = `${base}${item.href}`;
            const active = pathname === href || (item.href && pathname.startsWith(href));
            return (
              <Link
                key={item.href}
                href={href}
                className={`block rounded px-2 py-1.5 ${
                  active
                    ? 'bg-brand text-white'
                    : 'text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-gray-200 px-6 py-3 dark:border-gray-800">
          <span className="text-sm text-gray-500">{t.admin.title}</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-600 dark:text-gray-300">
              {user.displayName}{' '}
              <span className="text-xs text-gray-400">({user.roles.join(', ') || 'no role'})</span>
            </span>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => router.replace(`/${locale}/admin/login`));
              }}
              className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
            >
              Sign out
            </button>
          </div>
        </header>
        <main id="main" className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
