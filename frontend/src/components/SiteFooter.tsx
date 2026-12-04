import { getDictionary, type Locale } from '@/lib/i18n';

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <footer className="mt-16 border-t border-gray-200 py-8 text-sm text-gray-500 dark:border-gray-800">
      <div className="mx-auto max-w-6xl px-4">
        <p className="font-semibold text-gray-700 dark:text-gray-300">{t.siteName}</p>
        <p className="mt-1 max-w-xl">{t.tagline}</p>
        <p className="mt-4 text-xs">
          AI-assisted content. News is researched with AI web-search grounding and
          source-attributed. Financial data, where shown, uses licensed providers with
          timestamps and risk disclaimers.
        </p>
        <p className="mt-2 text-xs">© {new Date().getFullYear()} India Articles.</p>
      </div>
    </footer>
  );
}
