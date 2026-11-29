import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'zh' | 'en';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (zh: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const DOMAIN_EN_MAP: Record<string, string> = {
  'AI与世界模型': 'AI & World Models',
  '能源': 'Energy',
  '具身智能': 'Embodied AI',
  '软件': 'Software',
  '生活': 'Daily Life & Macro',
  '就业': 'Jobs & Workforce',
  '半导体与算力基础设施': 'Semiconductors & Compute Infrastructure',
  '电力与电网': 'Power & Grids',
  '汽车与自动驾驶': 'Automotive & Autonomous Driving',
  '金融与资本配置': 'Finance & Capital Allocation',
  '公共政策与治理': 'Public Policy & Governance',
  '医药与生命科学': 'Pharma & Life Sciences',
  '工业制造与物流': 'Industrial Manufacturing & Logistics',
};

const CATEGORY_EN_MAP: Record<string, string> = {
  'AI与世界模型': 'AI & World Models',
  '前沿科研与学术': 'Frontier Research & Academia',
  '算力与科技巨头': 'Compute & Tech Giants',
  '具身智能与硬件': 'Embodied AI & Hardware',
  '能源与基础设施': 'Energy & Infrastructure',
  '智能汽车与消费制造': 'Smart EV & Consumer Tech',
  '金融投资与宏观': 'Finance, Investing & Macro',
  '公共政策与治理': 'Public Policy & Governance',
  '电商互联网与云': 'Internet, E-Commerce & Cloud',
  '医药与生命科学': 'Pharma & Life Sciences',
  '工业制造与物流': 'Industrial Manufacturing & Logistics',
};

const HORIZON_EN_MAP: Record<string, string> = {
  '1m': 'Next 1M',
  '3m': 'Next 3M',
  '6m': 'Next 6M',
  '9m': 'Next 9M',
  '12m': 'Next 12M',
  '1y': 'Next 1Y',
  '3y': 'Next 3Y',
  '5y': 'Next 5Y',
  '10y': 'Next 10Y',
  none: 'Core Tenet',
};

const VIEWPOINT_TYPE_EN_MAP: Record<string, string> = {
  value: 'Core Value',
  prediction: 'Forecast',
  judgment: 'Judgment',
};

const PLATFORM_EN_MAP: Record<string, string> = {
  youtube: 'YouTube Video',
  podcast: 'Podcast Transcript',
  interview: 'Interview & Event Coverage',
  filing: 'Earnings & Filings',
  x: 'X (Twitter)',
  paper: 'Academic Paper',
  news: 'Official Release',
  manual: 'Manual Clip',
};

export function localizeDomain(domain: string, lang: AppLanguage): string {
  if (lang === 'zh') return domain;
  return DOMAIN_EN_MAP[domain] ?? domain;
}

export function localizeCategory(category: string, lang: AppLanguage): string {
  if (lang === 'zh') return category;
  return CATEGORY_EN_MAP[category] ?? category;
}

export function localizeHorizon(horizon: string, lang: AppLanguage, zhFallback: string): string {
  if (lang === 'zh') return zhFallback;
  return HORIZON_EN_MAP[horizon] ?? zhFallback;
}

export function localizeViewpointType(type: string, lang: AppLanguage, zhFallback: string): string {
  if (lang === 'zh') return zhFallback;
  return VIEWPOINT_TYPE_EN_MAP[type] ?? zhFallback;
}

export function localizePlatform(platform: string, lang: AppLanguage, zhFallback: string): string {
  if (lang === 'zh') return zhFallback;
  return PLATFORM_EN_MAP[platform] ?? zhFallback;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    if (typeof window === 'undefined') return 'zh';
    const stored = localStorage.getItem('lang');
    return stored === 'en' ? 'en' : 'zh';
  });

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    localStorage.setItem('lang', lang);
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'zh' ? 'en' : 'zh'));
  }, []);

  const t = useCallback(
    (zh: string, en: string) => (lang === 'en' ? en : zh),
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
