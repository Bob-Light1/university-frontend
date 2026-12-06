/**
 * @file ShowcaseContext.jsx
 * @description The institution showcase payload, fetched once per locale and
 * shared by every public surface (home sections, navbar, footer, metadata).
 *
 * Mounted at the root so the browser metadata can read it, but LAZY: nothing is
 * requested until a public page calls `useShowcase()`. Signed-in workspaces
 * therefore never pay for it.
 *
 * FAIL CLOSED: when the read fails and nothing was loaded before, the effective
 * mode is sign-in only. A client who asked for the presentation to be removed
 * must never see it come back because the API was briefly unreachable.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { fetchPublicShowcase } from '../services/showcaseService';
import { SHOWCASE_MODE } from '../config/showcaseConstants';
import { publicIdentity } from '../client/components/home/showcaseModel';

/** Last mode served, so a returning visitor does not see the wrong layout flash. */
const MODE_STORAGE_KEY = 'erp_showcase_mode';

const ShowcaseContext = createContext(null);

const readStoredMode = () => {
  try {
    const mode = localStorage.getItem(MODE_STORAGE_KEY);
    return Object.values(SHOWCASE_MODE).includes(mode) ? mode : null;
  } catch { return null; }
};

const storeMode = (mode) => {
  try { localStorage.setItem(MODE_STORAGE_KEY, mode); } catch { /* private browsing: nothing to keep */ }
};

/** The showcase speaks the ten ERP locales; `zh` resolves to `zh-CN`. */
const showcaseLocale = (language) => {
  const base = String(language || 'en').split('-')[0];
  return base === 'zh' ? 'zh-CN' : base;
};

/** Root provider; renders its children unchanged. */
export function ShowcaseProvider({ children }) {
  const { language } = useLanguage();
  const locale = showcaseLocale(language);
  const [requested, setRequested] = useState(false);
  const [result, setResult] = useState({ locale: null, data: null, failed: false });

  useEffect(() => {
    if (!requested) return undefined;
    const controller = new AbortController();
    fetchPublicShowcase(locale, { signal: controller.signal }).then((data) => {
      storeMode(data.mode);
      setResult({ locale, data, failed: false });
    }, () => {
      if (controller.signal.aborted) return;
      // Keep what was already shown in another language: it is the same deployment.
      setResult((previous) => ({ locale, data: previous.data, failed: true }));
    });
    return () => controller.abort();
  }, [requested, locale]);

  const request = useCallback(() => setRequested(true), []);
  const value = useMemo(() => {
    const settled = result.locale === locale;
    const data = result.data;
    let mode = data?.mode ?? null;
    if (!mode && settled && result.failed) mode = SHOWCASE_MODE.LOGIN;
    return {
      request,
      data,
      mode,
      loading: requested && !settled,
      failed: settled && result.failed,
      // For a first paint before the answer arrives.
      expectedMode: mode ?? readStoredMode(),
    };
  }, [request, requested, result, locale]);

  return <ShowcaseContext.Provider value={value}>{children}</ShowcaseContext.Provider>;
}

const noop = () => {};

/**
 * Fixed payload for the ADMIN live preview: the public sections render exactly
 * what the server computed for the draft, and nothing is requested.
 */
export function ShowcasePreviewProvider({ data, children }) {
  const value = useMemo(() => ({
    request: noop, data, mode: data?.mode ?? null, loading: !data, failed: false, expectedMode: null,
  }), [data]);
  return <ShowcaseContext.Provider value={value}>{children}</ShowcaseContext.Provider>;
}

/** Read the showcase, requesting it on first use. For public pages. */
// eslint-disable-next-line react-refresh/only-export-components
export function useShowcase() {
  const context = useContext(ShowcaseContext);
  if (!context) throw new Error('useShowcase must be used within a ShowcaseProvider');
  const { request } = context;
  useEffect(() => { request(); }, [request]);
  return context;
}

/** Read whatever is loaded without requesting it (metadata, shared chrome). */
// eslint-disable-next-line react-refresh/only-export-components
export function useShowcaseSnapshot() {
  return useContext(ShowcaseContext);
}

/**
 * The identity a signed-out page may show — establishment name, and the
 * product only in FULL mode. For the public pages outside the showcase itself
 * (sign-in, account activation): a client who asked for the platform's name to
 * be removed must not find it again one click further. Requests the showcase.
 * @returns {{ name: string, product: boolean }}
 */
// eslint-disable-next-line react-refresh/only-export-components
export function usePublicIdentity() {
  const { data, mode } = useShowcase();
  return publicIdentity(data, mode);
}
