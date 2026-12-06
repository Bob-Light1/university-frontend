/**
 * @file BrandMetadata.jsx
 * @description Synchronize browser metadata with deployment identity and locale.
 *
 * On the public pages the title names the establishment, and names the
 * platform only in FULL showcase mode. It reads the showcase without requesting
 * it: the public pages request it, signed-in workspaces never do.
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { SHOWCASE_MODE } from '../../config/showcaseConstants';
import { useShowcaseSnapshot } from '../../context/ShowcaseContext';
import { useAppTranslation } from '../../hooks/useAppTranslation';

/** Signed-out pages: the public shell, the operator sign-in, account activation. */
const PUBLIC_PATHS = new Set(['/', '/login', '/contact', '/register', '/admin/login']);
const isPublicPath = (pathname) => PUBLIC_PATHS.has(pathname) || pathname === '/activate' || pathname.startsWith('/activate/');

/** Apply localized metadata without changing authenticated theme preferences. */
export default function BrandMetadata() {
  const { t } = useAppTranslation('home');
  const { pathname } = useLocation();
  const showcase = useShowcaseSnapshot();
  const publicPage = isPublicPath(pathname);
  const institution = showcase?.data?.institutionName || BRAND.institution;
  const full = (showcase?.mode ?? showcase?.expectedMode) === SHOWCASE_MODE.FULL;

  useEffect(() => {
    let title = `${BRAND.name} — ${t('product')}`;
    if (publicPage && institution) title = `${institution} — ${t('meta.title')}`;
    else if (publicPage && !full) title = t('meta.title');
    document.title = title;
    const description = publicPage ? t('meta.description') : t('product');
    for (const [name, content] of [['description', description], ['application-name', publicPage && institution ? institution : BRAND.name]]) {
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (!tag) { tag = document.createElement('meta'); tag.name = name; document.head.append(tag); }
      tag.content = content;
    }
    const icon = document.querySelector('link[rel="icon"]');
    if (icon) { icon.href = BRAND.icon; icon.removeAttribute('type'); }
  }, [t, publicPage, institution, full]);
  return null;
}
