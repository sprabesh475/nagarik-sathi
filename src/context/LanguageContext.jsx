import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/translations';

const LANG_STORAGE_KEY = 'nagarik_sathi_lang';
const VALID_LANGS = ['en', 'ne', 'new'];
const LanguageContext = createContext(null);

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function isDevanagariLang(lang) {
  return lang === 'ne' || lang === 'new';
}

export function toDevanagariDigits(value) {
  return String(value).replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)]);
}

export function formatNpr(amount, lang = 'en') {
  if (amount === null || amount === undefined) return '';
  if (amount === 0) {
    if (lang === 'new') return 'नि:शुल्क';
    if (lang === 'ne') return 'नि:शुल्क';
    return 'Free';
  }
  const formatted = Number(amount).toLocaleString('en-IN');
  return isDevanagariLang(lang) ? `रु. ${toDevanagariDigits(formatted)}` : `NPR ${formatted}`;
}

export function formatCompactNpr(amount, lang = 'en') {
  const num = Number(amount) || 0;
  if (num >= 10000000) {
    const val = (num / 10000000).toFixed(2).replace(/\.00$/, '');
    return isDevanagariLang(lang) ? `रु. ${toDevanagariDigits(val)} करोड` : `NPR ${val} Cr`;
  }
  if (num >= 100000) {
    const val = (num / 100000).toFixed(1).replace(/\.0$/, '');
    return isDevanagariLang(lang) ? `रु. ${toDevanagariDigits(val)} लाख` : `NPR ${val} Lakh`;
  }
  return formatNpr(num, lang);
}

export function LanguageProvider({ children }) {
  const [hasSavedLang] = useState(() => {
    try {
      return VALID_LANGS.includes(localStorage.getItem(LANG_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return VALID_LANGS.includes(saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = (next) => {
    if (VALID_LANGS.includes(next)) {
      setLangState(next);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage quota issues
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => {
    const dict = translations[lang] || translations.en;

    const t = (path) => {
      const keys = path.split('.');
      let cur = dict;
      for (const k of keys) {
        if (cur && Object.prototype.hasOwnProperty.call(cur, k)) {
          cur = cur[k];
        } else {
          return path;
        }
      }
      return cur;
    };

    const bi = (localizedObj) => {
      if (!localizedObj) return '';
      if (typeof localizedObj === 'string') return localizedObj;
      return localizedObj[lang] || localizedObj.ne || localizedObj.en || '';
    };

    const num = (val) => (isDevanagariLang(lang) ? toDevanagariDigits(val) : String(val));

    return {
      lang,
      setLang,
      hasSavedLang,
      isDevanagari: isDevanagariLang(lang),
      t,
      bi,
      num,
    };
  }, [lang, hasSavedLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
