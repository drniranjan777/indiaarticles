import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../globals.css';
import { getDictionary, isLocale, locales, type Locale } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'India Articles',
  description: 'AI-assisted, source-backed multilingual news and market intelligence.',
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const t = getDictionary(locale as Locale);

  return (
    <html lang={locale}>
      <body className="min-h-screen antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-1 focus:text-white"
        >
          Skip to content
        </a>
        {/* Header + footer are rendered inside each page to keep the admin
            layout independent; the dictionary preload warms them here. */}
        <div data-site={t.siteName}>{children}</div>
      </body>
    </html>
  );
}
