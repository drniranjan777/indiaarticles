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
  tagline: string; // masthead strapline
  intro: string; // longer description (footer / about)
  placeholder: string;
  newsletterCta: string;
  utility: { about: string; contact: string; advertise: string; sitemap: string };
  nav: { home: string; markets: string; about: string; admin: string; more: string; search: string };
  sections: {
    breaking: string;
    topStories: string;
    categories: string;
    latest: string;
    latestNews: string;
    marketOverview: string;
    newsletter: string;
    liveMarkets: string;
    trending: string;
    analysis: string;
    viewAll: string;
    minRead: string;
  };
  marketTabs: { india: string; us: string; europe: string; asia: string; global: string };
  analysisTabs: { technical: string; topStocks: string; sector: string; ipo: string };
  home: {
    heroPlaceholder: string;
    marketClosed: string;
    demoData: string;
    dataUnavailable: string;
    supportResistance: string;
    readMore: string;
  };
  newsletterBox: { title: string; sub: string; placeholder: string; trust: string };
  footer: {
    desc: string;
    quickLinks: string;
    categories: string;
    markets: string;
    more: string;
    marketData: string;
    rights: string;
    disclaimer: string;
    aiDisclosure: string;
    financialDisclaimer: string;
    madeWith: string;
    privacy: string;
    terms: string;
    editorial: string;
    exploreMarkets: string;
    liveUpdates: string;
    realtime: string;
    expert: string;
  };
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
  tagline: 'Trusted News. In-Depth Analysis.',
  intro:
    'Your trusted source for the latest news, market insights and in-depth analysis from India and around the world — in English, Hindi and Telugu.',
  placeholder: 'Stories appear here once the AI newsroom pipeline publishes.',
  newsletterCta: 'Subscribe',
  utility: { about: 'About', contact: 'Contact', advertise: 'Advertise', sitemap: 'Sitemap' },
  nav: { home: 'Home', markets: 'Markets', about: 'About', admin: 'Admin', more: 'More', search: 'Search' },
  sections: {
    breaking: 'Breaking News',
    topStories: 'Top Stories',
    categories: 'Categories',
    latest: 'Latest News',
    latestNews: 'Latest News',
    marketOverview: 'Market Overview',
    newsletter: 'Newsletter',
    liveMarkets: 'Live Stock Markets',
    trending: 'Trending Now',
    analysis: 'Stock Market Analysis',
    viewAll: 'View All',
    minRead: 'min read',
  },
  marketTabs: { india: 'India', us: 'US', europe: 'Europe', asia: 'Asia', global: 'Global' },
  analysisTabs: {
    technical: 'Technical Analysis',
    topStocks: 'Top Stocks',
    sector: 'Sector Performance',
    ipo: 'IPO',
  },
  home: {
    heroPlaceholder: 'Top story headlines will appear here once content is published.',
    marketClosed: 'Market Closed',
    demoData: 'Demo data',
    dataUnavailable: 'Market data unavailable',
    supportResistance: 'Key support and resistance levels for traders',
    readMore: 'Read More',
  },
  newsletterBox: {
    title: 'Get Daily News Delivered to Your Inbox',
    sub: 'Daily highlights, market updates and analysis — straight to your inbox.',
    placeholder: 'Enter your email address',
    trust: 'No spam. Unsubscribe anytime.',
  },
  footer: {
    desc:
      'Your trusted source for the latest news, market insights and in-depth analysis from India and around the world.',
    quickLinks: 'Quick Links',
    categories: 'Categories',
    markets: 'Markets',
    more: 'More',
    marketData: 'Market Data',
    rights: 'All Rights Reserved.',
    disclaimer: 'Disclaimer',
    aiDisclosure: 'AI Disclosure',
    financialDisclaimer: 'Financial Disclaimer',
    madeWith: 'for a Better Informed India',
    privacy: 'Privacy Policy',
    terms: 'Terms & Conditions',
    editorial: 'Editorial Policy',
    exploreMarkets: 'Explore Markets',
    liveUpdates: 'Live Market Updates',
    realtime: 'Real-Time Analysis',
    expert: 'Expert Insights',
  },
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
  tagline: 'विश्वसनीय समाचार। गहन विश्लेषण।',
  intro:
    'भारत और दुनिया भर से नवीनतम समाचार, बाज़ार अंतर्दृष्टि और गहन विश्लेषण का आपका विश्वसनीय स्रोत — अंग्रेज़ी, हिन्दी और तेलुगु में।',
  placeholder: 'एआई न्यूज़रूम पाइपलाइन प्रकाशित होने पर समाचार यहाँ दिखेंगे।',
  newsletterCta: 'सदस्यता लें',
  utility: { about: 'परिचय', contact: 'संपर्क', advertise: 'विज्ञापन', sitemap: 'साइटमैप' },
  nav: { home: 'होम', markets: 'बाज़ार', about: 'परिचय', admin: 'एडमिन', more: 'और', search: 'खोज' },
  sections: {
    breaking: 'ताज़ा खबर',
    topStories: 'मुख्य समाचार',
    categories: 'श्रेणियाँ',
    latest: 'नवीनतम समाचार',
    latestNews: 'नवीनतम समाचार',
    marketOverview: 'बाज़ार अवलोकन',
    newsletter: 'न्यूज़लेटर',
    liveMarkets: 'लाइव शेयर बाज़ार',
    trending: 'ट्रेंडिंग',
    analysis: 'शेयर बाज़ार विश्लेषण',
    viewAll: 'सभी देखें',
    minRead: 'मिनट पढ़ें',
  },
  marketTabs: { india: 'भारत', us: 'अमेरिका', europe: 'यूरोप', asia: 'एशिया', global: 'वैश्विक' },
  analysisTabs: {
    technical: 'तकनीकी विश्लेषण',
    topStocks: 'टॉप स्टॉक्स',
    sector: 'सेक्टर प्रदर्शन',
    ipo: 'आईपीओ',
  },
  home: {
    heroPlaceholder: 'सामग्री प्रकाशित होने पर प्रमुख समाचार यहाँ दिखेंगे।',
    marketClosed: 'बाज़ार बंद',
    demoData: 'डेमो डेटा',
    dataUnavailable: 'बाज़ार डेटा उपलब्ध नहीं',
    supportResistance: 'व्यापारियों के लिए प्रमुख समर्थन और प्रतिरोध स्तर',
    readMore: 'और पढ़ें',
  },
  newsletterBox: {
    title: 'रोज़ाना समाचार अपने इनबॉक्स में पाएँ',
    sub: 'रोज़ की मुख्य बातें, बाज़ार अपडेट और विश्लेषण — सीधे आपके इनबॉक्स में।',
    placeholder: 'अपना ईमेल पता दर्ज करें',
    trust: 'कोई स्पैम नहीं। कभी भी सदस्यता छोड़ें।',
  },
  footer: {
    desc:
      'भारत और दुनिया भर से नवीनतम समाचार, बाज़ार अंतर्दृष्टि और गहन विश्लेषण का आपका विश्वसनीय स्रोत।',
    quickLinks: 'त्वरित लिंक',
    categories: 'श्रेणियाँ',
    markets: 'बाज़ार',
    more: 'और',
    marketData: 'बाज़ार डेटा',
    rights: 'सर्वाधिकार सुरक्षित।',
    disclaimer: 'अस्वीकरण',
    aiDisclosure: 'एआई प्रकटीकरण',
    financialDisclaimer: 'वित्तीय अस्वीकरण',
    madeWith: 'एक बेहतर सूचित भारत के लिए',
    privacy: 'गोपनीयता नीति',
    terms: 'नियम और शर्तें',
    editorial: 'संपादकीय नीति',
    exploreMarkets: 'बाज़ार देखें',
    liveUpdates: 'लाइव बाज़ार अपडेट',
    realtime: 'रीयल-टाइम विश्लेषण',
    expert: 'विशेषज्ञ राय',
  },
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
  tagline: 'విశ్వసనీయ వార్తలు. లోతైన విశ్లేషణ.',
  intro:
    'భారతదేశం మరియు ప్రపంచవ్యాప్తంగా తాజా వార్తలు, మార్కెట్ అంతర్దృష్టులు మరియు లోతైన విశ్లేషణకు మీ విశ్వసనీయ మూలం — ఇంగ్లిష్, హిందీ, తెలుగులో.',
  placeholder: 'AI న్యూస్‌రూమ్ పైప్‌లైన్ ప్రచురించిన తర్వాత వార్తలు ఇక్కడ కనిపిస్తాయి.',
  newsletterCta: 'సభ్యత్వం',
  utility: { about: 'గురించి', contact: 'సంప్రదించండి', advertise: 'ప్రకటన', sitemap: 'సైట్‌మ్యాప్' },
  nav: { home: 'హోమ్', markets: 'మార్కెట్లు', about: 'గురించి', admin: 'అడ్మిన్', more: 'మరిన్ని', search: 'వెతుకు' },
  sections: {
    breaking: 'బ్రేకింగ్ న్యూస్',
    topStories: 'ముఖ్య వార్తలు',
    categories: 'వర్గాలు',
    latest: 'తాజా వార్తలు',
    latestNews: 'తాజా వార్తలు',
    marketOverview: 'మార్కెట్ అవలోకనం',
    newsletter: 'న్యూస్‌లెటర్',
    liveMarkets: 'లైవ్ స్టాక్ మార్కెట్లు',
    trending: 'ట్రెండింగ్',
    analysis: 'స్టాక్ మార్కెట్ విశ్లేషణ',
    viewAll: 'అన్నీ చూడండి',
    minRead: 'నిమి. చదవడానికి',
  },
  marketTabs: { india: 'భారత్', us: 'యూఎస్', europe: 'యూరప్', asia: 'ఆసియా', global: 'ప్రపంచ' },
  analysisTabs: {
    technical: 'సాంకేతిక విశ్లేషణ',
    topStocks: 'టాప్ స్టాక్స్',
    sector: 'సెక్టార్ పనితీరు',
    ipo: 'ఐపీఓ',
  },
  home: {
    heroPlaceholder: 'కంటెంట్ ప్రచురించిన తర్వాత ప్రధాన వార్తలు ఇక్కడ కనిపిస్తాయి.',
    marketClosed: 'మార్కెట్ మూసివేయబడింది',
    demoData: 'డెమో డేటా',
    dataUnavailable: 'మార్కెట్ డేటా అందుబాటులో లేదు',
    supportResistance: 'ట్రేడర్ల కోసం కీలక మద్దతు మరియు నిరోధక స్థాయిలు',
    readMore: 'మరింత చదవండి',
  },
  newsletterBox: {
    title: 'రోజువారీ వార్తలు మీ ఇన్‌బాక్స్‌కు',
    sub: 'రోజువారీ ముఖ్యాంశాలు, మార్కెట్ అప్‌డేట్‌లు మరియు విశ్లేషణ — నేరుగా మీ ఇన్‌బాక్స్‌కు.',
    placeholder: 'మీ ఇమెయిల్ చిరునామా నమోదు చేయండి',
    trust: 'స్పామ్ లేదు. ఎప్పుడైనా అన్‌సబ్‌స్క్రైబ్ చేయండి.',
  },
  footer: {
    desc:
      'భారతదేశం మరియు ప్రపంచవ్యాప్తంగా తాజా వార్తలు, మార్కెట్ అంతర్దృష్టులు మరియు లోతైన విశ్లేషణకు మీ విశ్వసనీయ మూలం.',
    quickLinks: 'త్వరిత లింక్‌లు',
    categories: 'వర్గాలు',
    markets: 'మార్కెట్లు',
    more: 'మరిన్ని',
    marketData: 'మార్కెట్ డేటా',
    rights: 'సర్వ హక్కులు ప్రత్యేకించబడ్డాయి.',
    disclaimer: 'నిరాకరణ',
    aiDisclosure: 'AI వెల్లడి',
    financialDisclaimer: 'ఆర్థిక నిరాకరణ',
    madeWith: 'మెరుగైన సమాచార భారతదేశం కోసం',
    privacy: 'గోప్యతా విధానం',
    terms: 'నిబంధనలు & షరతులు',
    editorial: 'సంపాదకీయ విధానం',
    exploreMarkets: 'మార్కెట్లు చూడండి',
    liveUpdates: 'లైవ్ మార్కెట్ అప్‌డేట్‌లు',
    realtime: 'రియల్-టైమ్ విశ్లేషణ',
    expert: 'నిపుణుల అభిప్రాయాలు',
  },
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
