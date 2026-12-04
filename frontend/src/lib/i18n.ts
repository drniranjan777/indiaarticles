export const locales = ['en', 'hi', 'te'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const localeNames: Record<Locale, string> = {
  en: 'English',
  hi: 'हिन्दी',
  te: 'తెలుగు',
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

type Dictionary = {
  siteName: string;
  tagline: string;
  nav: { home: string; markets: string; about: string; admin: string };
  sections: {
    breaking: string;
    topStories: string;
    categories: string;
    latest: string;
    marketOverview: string;
    newsletter: string;
  };
  placeholder: string;
  newsletterCta: string;
  admin: {
    title: string;
    dashboard: string;
    newsroom: string;
    content: string;
    sources: string;
    ai: string;
    automation: string;
    financial: string;
    seo: string;
    system: string;
    welcome: string;
  };
};

const en: Dictionary = {
  siteName: 'India Articles',
  tagline: 'AI-assisted, source-backed news in English, Hindi and Telugu.',
  nav: { home: 'Home', markets: 'Markets', about: 'About', admin: 'Admin' },
  sections: {
    breaking: 'Breaking',
    topStories: 'Top Stories',
    categories: 'Categories',
    latest: 'Latest News',
    marketOverview: 'Market Overview',
    newsletter: 'Newsletter',
  },
  placeholder: 'Content appears here once the AI newsroom pipeline is live (Phase 2–3).',
  newsletterCta: 'Subscribe',
  admin: {
    title: 'Admin Console',
    dashboard: 'Dashboard',
    newsroom: 'AI Newsroom',
    content: 'Content',
    sources: 'Sources',
    ai: 'AI Configuration',
    automation: 'Automation',
    financial: 'Financial',
    seo: 'SEO & Analytics',
    system: 'System',
    welcome: 'Phase 1 shell — modules are wired up in later phases.',
  },
};

const hi: Dictionary = {
  siteName: 'India Articles',
  tagline: 'एआई-समर्थित, स्रोत-आधारित समाचार — अंग्रेज़ी, हिन्दी और तेलुगु में।',
  nav: { home: 'होम', markets: 'बाज़ार', about: 'परिचय', admin: 'एडमिन' },
  sections: {
    breaking: 'ताज़ा',
    topStories: 'मुख्य समाचार',
    categories: 'श्रेणियाँ',
    latest: 'नवीनतम समाचार',
    marketOverview: 'बाज़ार अवलोकन',
    newsletter: 'न्यूज़लेटर',
  },
  placeholder: 'एआई न्यूज़रूम पाइपलाइन सक्रिय होने पर सामग्री यहाँ दिखेगी (चरण 2–3)।',
  newsletterCta: 'सदस्यता लें',
  admin: {
    title: 'एडमिन कंसोल',
    dashboard: 'डैशबोर्ड',
    newsroom: 'एआई न्यूज़रूम',
    content: 'सामग्री',
    sources: 'स्रोत',
    ai: 'एआई कॉन्फ़िगरेशन',
    automation: 'स्वचालन',
    financial: 'वित्तीय',
    seo: 'एसईओ और एनालिटिक्स',
    system: 'सिस्टम',
    welcome: 'चरण 1 शेल — मॉड्यूल बाद के चरणों में जोड़े जाएँगे।',
  },
};

const te: Dictionary = {
  siteName: 'India Articles',
  tagline: 'AI-సహాయంతో, మూలాధారిత వార్తలు — ఇంగ్లిష్, హిందీ, తెలుగులో.',
  nav: { home: 'హోమ్', markets: 'మార్కెట్లు', about: 'గురించి', admin: 'అడ్మిన్' },
  sections: {
    breaking: 'తాజా',
    topStories: 'ముఖ్య వార్తలు',
    categories: 'వర్గాలు',
    latest: 'తాజా వార్తలు',
    marketOverview: 'మార్కెట్ అవలోకనం',
    newsletter: 'న్యూస్‌లెటర్',
  },
  placeholder: 'AI న్యూస్‌రూమ్ పైప్‌లైన్ ప్రారంభమైన తర్వాత కంటెంట్ ఇక్కడ కనిపిస్తుంది (దశ 2–3).',
  newsletterCta: 'సభ్యత్వం',
  admin: {
    title: 'అడ్మిన్ కన్సోల్',
    dashboard: 'డాష్‌బోర్డ్',
    newsroom: 'AI న్యూస్‌రూమ్',
    content: 'కంటెంట్',
    sources: 'మూలాలు',
    ai: 'AI కాన్ఫిగరేషన్',
    automation: 'ఆటోమేషన్',
    financial: 'ఆర్థిక',
    seo: 'SEO & అనలిటిక్స్',
    system: 'సిస్టమ్',
    welcome: 'దశ 1 షెల్ — మాడ్యూల్స్ తర్వాతి దశల్లో చేర్చబడతాయి.',
  },
};

const dictionaries: Record<Locale, Dictionary> = { en, hi, te };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
