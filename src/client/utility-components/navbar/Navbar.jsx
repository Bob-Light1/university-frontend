/**
 * @file Navbar.jsx
 * @description Accessible public navigation. Its anchors follow the sections the
 * showcase actually renders; a signed-in visitor gets "My space" instead of
 * "Sign in". No sales link: platform promotion lives in the footer, FULL mode only.
 * The bar turns to frosted glass once the page scrolls; on the home page a thin
 * line shows the reading progress (written directly, no re-render per scroll).
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LoginOutlined, Menu, Close, Language, DarkModeOutlined, LightModeOutlined, SpaceDashboardOutlined } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { setThemeMode } from '../../../theme/themeMode';
import Brand from '../../../components/shared/Brand';
import { BRAND } from '../../../config/brand';
import { SHOWCASE_MODE } from '../../../config/showcaseConstants';
import { useShowcase } from '../../../context/ShowcaseContext';
import { activeAnchors, publicIdentity } from '../../components/home/showcaseModel';
import { useOwnSpace } from '../../components/home/sections/SignInAction';
import { useAppTranslation } from '../../../hooks/useAppTranslation';
import { useLanguage } from '../../../hooks/useLanguage';
import '../../styles/public-shell.css';

/** Public navigation with local-only locale persistence for anonymous visitors. */
export default function Navbar() {
  const dark = useTheme().palette.mode === 'dark';
  const { t } = useAppTranslation('home');
  const { language, changeLanguage, supportedLangs, languageMeta } = useLanguage();
  const { pathname, key } = useLocation();
  const { data, mode } = useShowcase();
  const space = useOwnSpace();
  const { name, product } = publicIdentity(data, mode);
  const anchors = activeAnchors(data);
  const [openAt, setOpenAt] = useState(null);
  const open = openAt === key;
  const header = useRef(null);
  const toggle = useRef(null);
  const progress = useRef(null);
  const close = () => setOpenAt(null);
  useEffect(() => {
    const nav = header.current;
    if (!nav) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      nav.toggleAttribute('data-scrolled', window.scrollY > 8);
      if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1).toFixed(4) : 0})`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    // First reading on the next frame, not during the commit: it reads layout,
    // which here forced a full layout of the just-mounted page, done again once
    // the other mount effects had run (home-perf-qa, throttled phone).
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    header.current?.querySelector('#product-navigation a')?.focus({ preventScroll: true });
    const dismiss = event => { if (!header.current?.contains(event.target)) setOpenAt(null); };
    const desktop = window.matchMedia('(min-width: 1101px)');
    const resize = () => { if (desktop.matches) setOpenAt(null); };
    document.addEventListener('pointerdown', dismiss);
    desktop.addEventListener('change', resize);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      desktop.removeEventListener('change', resize);
    };
  }, [open]);
  return <header ref={header} className="product-nav" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }} onKeyDown={(event) => {
    if (event.key === 'Escape' && open) { close(); toggle.current?.focus(); }
  }}>
    <a className="product-skip" href="#main-content">{t('skip')}</a>
    <div className="product-container product-nav-inner">
      <Link className="product-brand" to="/" onClick={close} aria-label={name ? `${name} — ${t('home')}` : t('home')}><Brand name={name} product={product} /></Link>
      <nav id="product-navigation" aria-label={t('navigation')} className={open ? 'product-links is-open' : 'product-links'}>
        {anchors.map(({ id, label }) => <a key={id} href={`${pathname === '/' ? '' : '/'}#${id}`} onClick={close}>{t(label)}</a>)}
        {mode === SHOWCASE_MODE.FULL && BRAND.salesHref && <Link to="/contact" aria-current={pathname === '/contact' ? 'page' : undefined} onClick={close}>{t('contact')}</Link>}
        <label className="product-language"><Language fontSize="small" /><span className="product-sr-only">{t('language')}</span><select data-testid="home-language" value={language.split('-')[0] === 'zh' ? 'zh-CN' : language.split('-')[0]} onChange={event => changeLanguage(event.target.value)}>{supportedLangs.map(code => <option key={code} value={code}>{languageMeta[code].nativeName}</option>)}</select></label>
      </nav>
      <div className="product-nav-controls">
      <button className="product-theme-toggle" type="button" data-testid="home-theme" aria-label={t(dark ? 'lightMode' : 'darkMode')} title={t(dark ? 'lightMode' : 'darkMode')} onClick={() => setThemeMode(dark ? 'light' : 'dark')}>{dark ? <LightModeOutlined /> : <DarkModeOutlined />}</button>
      {space
        ? <Link className="product-login" to={space} onClick={close} data-testid="home-my-space"><SpaceDashboardOutlined fontSize="small" /><span>{t('mySpace')}</span></Link>
        : <Link className="product-login" to="/login" aria-current={pathname === '/login' ? 'page' : undefined} onClick={close}><LoginOutlined fontSize="small" /><span>{t('login')}</span></Link>}
      <button ref={toggle} className="product-menu-toggle" type="button" data-testid="home-menu" aria-label={t('menu')} aria-expanded={open} aria-controls="product-navigation" onClick={() => setOpenAt(open ? null : key)}>{open ? <Close /> : <Menu />}</button>
      </div>
    </div>
    {pathname === '/' && <span ref={progress} className="product-progress" aria-hidden="true" />}
  </header>;
}
