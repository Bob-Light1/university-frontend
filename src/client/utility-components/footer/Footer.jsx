/**
 * @file Footer.jsx
 * @description Single public footer. Its links follow the sections the
 * showcase renders; "Powered by" and the sales link appear in FULL mode only,
 * so an establishment that chose INSTITUTION or LOGIN never shows the platform.
 */
import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Brand from '../../../components/shared/Brand';
import { BRAND } from '../../../config/brand';
import { SHOWCASE_MODE } from '../../../config/showcaseConstants';
import { useShowcase } from '../../../context/ShowcaseContext';
import { activeAnchors, enrollmentTarget, publicIdentity } from '../../components/home/showcaseModel';
import { useOwnSpace } from '../../components/home/sections/SignInAction';
import { useAppTranslation } from '../../../hooks/useAppTranslation';

export default function Footer() {
  const { t } = useAppTranslation('home');
  const navigate = useNavigate();
  const { data, mode } = useShowcase();
  const space = useOwnSpace();
  const activations = useRef([]);
  function openAdmin() {
    const now = performance.now();
    activations.current = [...activations.current.filter(time => now - time <= 2000), now];
    if (activations.current.length >= 3) {
      activations.current = [];
      navigate('/admin/login');
    }
  }
  const { name, product } = publicIdentity(data, mode);
  const full = mode === SHOWCASE_MODE.FULL;
  const enroll = enrollmentTarget(data);
  const enrollHref = enroll?.href ?? (enroll?.choices ? '/#campuses' : null);
  return <footer className="product-footer">
    <div className="product-container">
      <div className="product-footer-top">
        <div>
          <button type="button" className="product-brand product-admin-shortcut" aria-label={name ? `${name} — ${t('adminShortcut')}` : t('adminShortcut')} onClick={openAdmin} onBlur={() => { activations.current = []; }}><Brand name={name} product={product} /></button>
          {mode && mode !== SHOWCASE_MODE.LOGIN && <p>{t('footerBody')}</p>}
        </div>
        <div className="product-footer-links">
          {activeAnchors(data).map(({ id, label }) => <a key={id} href={`/#${id}`}>{t(label)}</a>)}
          {space ? <Link to={space}>{t('mySpace')}</Link> : <Link to="/login">{t('login')}</Link>}
          {full && BRAND.salesHref && <Link to="/contact">{t('contact')}</Link>}
        </div>
      </div>
      <div className="product-footer-bottom">
        <span>© {new Date().getFullYear()}{name && ` ${name}`}</span>
        <div>
          {BRAND.privacy && <a href={BRAND.privacy}>{t('privacy')}</a>}
          {BRAND.terms && <a href={BRAND.terms}>{t('terms')}</a>}
          {enrollHref && <a data-testid="home-enrollment" href={enrollHref}>{t('enrollment')} ↗</a>}
          {full && data?.productName && <span className="product-powered" data-testid="home-powered-by">{t('poweredBy', { product: data.productName })}</span>}
          {full && BRAND.salesHref && <a data-testid="home-sales" href={BRAND.salesHref}>{t('forInstitutions')}</a>}
        </div>
      </div>
    </div>
  </footer>;
}
