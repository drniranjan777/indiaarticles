'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { locales, localeNames, type Locale } from '@/lib/i18n';

export function LocaleSwitcher({ current }: { current: Locale }) {
  const pathname = usePathname() || `/${current}`;
  const segments = pathname.split('/');

  const hrefFor = (locale: Locale) => {
    const next = [...segments];
    next[1] = locale; // replace the locale segment
    return next.join('/') || `/${locale}`;
  };

  return (
    <nav aria-label="Language" className="flex items-center gap-1 text-sm">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={hrefFor(locale)}
          className={`rounded px-2 py-1 ${
            locale === current
              ? 'bg-brand text-white'
              : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
          }`}
          aria-current={locale === current ? 'true' : undefined}
        >
          {localeNames[locale]}
        </Link>
      ))}
    </nav>
  );
}
