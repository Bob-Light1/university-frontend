/**
 * @file ShowcasePreview.jsx
 * @description Framed live preview of the public home page, for the ADMIN
 * configuration screen (src/admin/components/showcase/).
 *
 * It renders the real public shell and sections against a payload the server
 * computed for the draft (POST /admin/showcase/preview), received by
 * `postMessage` from the parent frame. Nothing here re-implements a rule of the
 * showcase: what is previewed is what the server would serve.
 *
 * The preview shares the console's origin, hence its storage. It therefore
 * - accepts messages from the same origin and the parent frame only;
 * - switches language on a detector-less i18n clone, so the ADMIN's own
 *   language preference (cookie + localStorage) is never overwritten;
 * - renders as an anonymous visitor ("Sign in", not "My space");
 * - sets the preview's lang/dir on its container (see below);
 * - keeps links, the theme switch and the language list inert: following them
 *   would navigate the frame or write preferences shared with the console.
 */
import { useContext, useEffect, useMemo, useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { AuthContext } from '../../../context/AuthContext';
import { ShowcasePreviewProvider } from '../../../context/ShowcaseContext';
import { SHOWCASE_PREVIEW } from '../../../config/showcaseConstants';
import { RTL_LANGUAGES } from '../../../i18n/i18n';
import Client from '../../Client';
import Home from './Home';

/** A copy of the app's i18n instance whose language changes are never persisted. */
function usePreviewI18n() {
  const { i18n } = useTranslation();
  return useMemo(() => {
    const clone = i18n.cloneInstance({ lng: i18n.language });
    // `services` is a per-clone shallow copy: removing the detector here leaves
    // the application's instance untouched.
    delete clone.services.languageDetector;
    return clone;
  }, [i18n]);
}

/** Interactions that would leave the frame or write shared preferences. */
function keepInert(event) {
  const control = event.target.closest?.('a[href], .product-theme-toggle');
  if (!control) return;
  event.preventDefault();
  event.stopPropagation();
  // In-page anchors still scroll, so the section links remain demonstrable.
  const hash = control.getAttribute('href')?.split('#')[1];
  if (hash) document.getElementById(hash)?.scrollIntoView({ block: 'start' });
}

function keepLanguageInert(event) {
  if (event.target.matches?.('select')) event.stopPropagation();
}

export default function ShowcasePreview() {
  const previewI18n = usePreviewI18n();
  const auth = useContext(AuthContext);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (window.parent === window) return undefined;
    let latest = 0;
    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const message = event.data;
      if (message?.type !== SHOWCASE_PREVIEW.PAYLOAD || !message.data?.mode) return;
      const ticket = ++latest;
      previewI18n.changeLanguage(message.data.locale).then(() => {
        if (ticket === latest) setData(message.data);
      });
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: SHOWCASE_PREVIEW.READY }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [previewI18n]);

  const anonymous = useMemo(() => ({ ...auth, user: null }), [auth]);

  return <I18nextProvider i18n={previewI18n}>
    <AuthContext.Provider value={anonymous}>
      <ShowcasePreviewProvider data={data}>
        <meta name="robots" content="noindex" />
        {/* lang/dir on the container, not on <html>: the frame's own boot
            (session restore) re-applies the console language to the document. */}
        <div lang={data?.locale} dir={data && RTL_LANGUAGES.includes(data.locale) ? 'rtl' : 'ltr'}
          onClickCapture={keepInert} onChangeCapture={keepLanguageInert}>
          <Client><Home /></Client>
        </div>
      </ShowcasePreviewProvider>
    </AuthContext.Provider>
  </I18nextProvider>;
}
