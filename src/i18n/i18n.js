/**
 * @file i18n.js
 * @description Locale registry and ICU translation initialization.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import Backend from 'i18next-http-backend';
import LanguageDetector from 'i18next-browser-languagedetector';
import ICU from 'i18next-icu';
import { setLocale } from 'yup';

export const SUPPORTED_LANGUAGES = ['en', 'fr', 'es', 'ar', 'zh-CN', 'de', 'pt', 'it', 'ru', 'ja'];
export const RTL_LANGUAGES        = ['ar'];
export const DEFAULT_LANG         = 'en';

export const NAMESPACES = [
  'home', 'common', 'auth', 'academic', 'schedule', 'results', 'attendance',
  'examination', 'documents', 'finance', 'settings', 'notifications',
  'errors', 'print', 'gaet', 'staff', 'ai', 'admin', 'announcements',
];

// Language metadata (native name + flag country code for country-flag-icons)
export const LANGUAGE_META = {
  en:      { nativeName: 'English',    flagCode: 'GB' },
  fr:      { nativeName: 'Français',   flagCode: 'FR' },
  es:      { nativeName: 'Español',    flagCode: 'ES' },
  ar:      { nativeName: 'العربية',    flagCode: 'SA', rtl: true },
  'zh-CN': { nativeName: '中文',        flagCode: 'CN' },
  de:      { nativeName: 'Deutsch',    flagCode: 'DE' },
  pt:      { nativeName: 'Português',  flagCode: 'PT' },
  it:      { nativeName: 'Italiano',   flagCode: 'IT' },
  ru:      { nativeName: 'Русский',    flagCode: 'RU' },
  ja:      { nativeName: '日本語',      flagCode: 'JP' },
};

/*
 * Namespaces the public entry pages render with, beyond the eager ones. On those
 * landing URLs they are requested together at startup: otherwise each layer
 * asks for its own once it renders (common → home → auth), one network round
 * trip after another. The pages' chunks are preloaded likewise, in
 * routes/ClientRoutes.jsx. Measured with scripts/home-perf-qa.cjs.
 */
const ENTRY_NAMESPACES = Object.freeze({ '/': ['home'], '/login': ['home', 'auth'] });
const landingNamespaces = typeof window === 'undefined' ? [] : ENTRY_NAMESPACES[window.location.pathname] ?? [];

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(ICU)           // ICU replaces default parser — no {{}} interpolation
  .use(initReactI18next)
  .init({
    fallbackLng:   DEFAULT_LANG,
    supportedLngs: SUPPORTED_LANGUAGES,

    // Always-eager namespaces — loaded at startup (plus the landing page's own)
    ns:        ['common', 'errors', ...landingNamespaces],
    defaultNS: 'common',

    // Start loading during this evaluation rather than on a later task: the
    // requests then leave in a microtask, ahead of the page chunks that
    // ClientRoutes preloads one task later, whatever the module order. Behind
    // them, common.json waited 4 s on "Fast 3G" (home-perf-qa).
    initAsync: false,

    backend: {
      loadPath:          '/locales/{{lng}}/{{ns}}.json',
      queryStringParams: { v: import.meta.env.VITE_BUILD_HASH ?? '1' },
    },

    detection: {
      order:              ['cookie', 'localStorage', 'navigator'],
      lookupCookie:       'erp_lang',
      lookupLocalStorage: 'erp_language',
      caches:             ['cookie', 'localStorage'],
    },

    interpolation: { escapeValue: false },
    react:         { useSuspense: true },

    saveMissing: true,
    missingKeyHandler: (lngs, ns, key) => {
      if (import.meta.env.DEV) {
        console.warn(`[i18n] Missing: ${ns}:${key} (${lngs.join(', ')})`);
      } else {
        window.Sentry?.addBreadcrumb({ category: 'i18n', message: `Missing:${ns}:${key}` });
      }
    },
  });

// Sync Yup validation messages whenever language changes
i18n.on('languageChanged', () => {
  setLocale({
    mixed:  { required: () => i18n.t('errors:validation.required') },
    string: {
      email: ()        => i18n.t('errors:validation.email'),
      min:   ({ min }) => i18n.t('errors:validation.minLength', { min }),
      max:   ({ max }) => i18n.t('errors:validation.maxLength', { max }),
    },
    number: {
      min: ({ min }) => i18n.t('errors:validation.numberMin', { min }),
      max: ({ max }) => i18n.t('errors:validation.numberMax', { max }),
    },
  });
});

export default i18n;
