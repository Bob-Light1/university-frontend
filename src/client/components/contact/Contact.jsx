/**
 * @file Contact.jsx
 * @description Commercial contact of the platform, reachable only in FULL
 * showcase mode — an establishment that removed the platform's promotion has
 * no sales page. Never shows a fake form or fabricated contact details.
 */
import { Navigate } from 'react-router-dom';
import { BRAND } from '../../../config/brand';
import { SHOWCASE_MODE } from '../../../config/showcaseConstants';
import { useShowcase } from '../../../context/ShowcaseContext';
import { useAppTranslation } from '../../../hooks/useAppTranslation';

export default function Contact() {
  const { t } = useAppTranslation('home');
  const { mode } = useShowcase();
  if (!mode) return null;
  if (mode !== SHOWCASE_MODE.FULL) return <Navigate to="/" replace />;
  return <div className="product-home"><section className="product-container product-contact"><h1>{t('contactTitle')}</h1><p>{t(BRAND.salesHref ? 'contactBody' : 'contactUnavailable')}</p>{BRAND.salesHref && <a className="product-button" href={BRAND.salesHref}>{t('contact')}</a>}</section></div>;
}
