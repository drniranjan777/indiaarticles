import Link from 'next/link';
import { getDictionary, type Locale } from '@/lib/i18n';
import { LocaleSwitcher } from './LocaleSwitcher';

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <header className="border-b border-gray-200 dark:border-gray-800">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href={`/${locale}`} className="flex items-center gap-2">
          <span className="inline-block h-6 w-6 rounded-sm bg-gradient-to-b from-saffron via-white to-india ring-1 ring-gray-300" />
          <span className="text-lg font-bold tracking-tight">{t.siteName}</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
          <Link href={`/${locale}`} className="hover:text-brand">
            {t.nav.home}
          </Link>
          <Link href={`/${locale}/markets`} className="hover:text-brand">
            {t.nav.markets}
          </Link>
          <Link href={`/${locale}/about`} className="hover:text-brand">
            {t.nav.about}
          </Link>
          <Link href={`/${locale}/admin`} className="hover:text-brand">
            {t.nav.admin}
          </Link>
        </nav>
        <LocaleSwitcher current={locale} />
      </div>
    </header>
  );
}
