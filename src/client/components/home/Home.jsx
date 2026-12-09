/**
 * @file Home.jsx
 * @description Public home page: the presentation of the client establishment,
 * shaped by the ADMIN-controlled showcase (mode, sections, custom texts).
 * See backend docs/architecture/INSTITUTION_SHOWCASE.md.
 *
 * Three modes: FULL (institution + "Powered by"), INSTITUTION (no platform
 * promotion) and LOGIN (sign-in only, also the fallback when the showcase
 * cannot be read). Public content never grants access to what it describes.
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useShowcase } from '../../../context/ShowcaseContext';
import { SHOWCASE_MODE } from '../../../config/showcaseConstants';
import { showsCampuses } from './showcaseModel';
import HeroSection from './sections/HeroSection';
import FiguresSection from './sections/FiguresSection';
import BenefitsSection from './sections/BenefitsSection';
import RolesSection from './sections/RolesSection';
import CampusesSection from './sections/CampusesSection';
import TrustSection from './sections/TrustSection';
import FaqSection from './sections/FaqSection';
import ClosingSection from './sections/ClosingSection';
import SignInOnly from './sections/SignInOnly';
import HomeSkeleton from './sections/HomeSkeleton';
import StickyCta from './sections/StickyCta';
import '../../styles/showcase.css';

/** Scroll to the requested section once it exists (e.g. /#campuses from the old /allcampus). */
function useHashScroll(ready) {
  const { hash } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [ready, hash]);
}

export default function Home() {
  const { data, mode, expectedMode } = useShowcase();
  const ready = Boolean(mode && mode !== SHOWCASE_MODE.LOGIN);
  useHashScroll(ready);

  if (!mode) return expectedMode === SHOWCASE_MODE.LOGIN ? <SignInOnly /> : <HomeSkeleton />;
  if (mode === SHOWCASE_MODE.LOGIN) return <SignInOnly institutionName={data?.institutionName} />;

  const { sections } = data;
  return <div className="product-home showcase" data-testid="product-home" data-mode={mode}>
    <HeroSection data={data} />
    {sections.figures && data.figures && <FiguresSection data={data} />}
    {sections.benefits && <BenefitsSection />}
    {sections.roles && <RolesSection />}
    {showsCampuses(data) && <CampusesSection campuses={data.campuses} />}
    {sections.trust && <TrustSection />}
    {sections.faq && <FaqSection />}
    {sections.closing && <ClosingSection data={data} />}
    <StickyCta data={data} />
  </div>;
}
