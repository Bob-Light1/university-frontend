/**
 * @file StickyCta.jsx
 * @description Mobile call to action that docks at the bottom of the screen once
 * the hero has scrolled away, and steps aside when the footer arrives. Hidden on
 * wide screens (CSS) and `inert` whenever it is not shown, so it never traps
 * keyboard focus. It never repeats the hero's `home-primary` test id.
 */
import { useEffect, useState } from 'react';
import EnrollAction from './EnrollAction';
import SignInAction from './SignInAction';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function StickyCta({ data }) {
  const { t } = useAppTranslation('home');
  const [pastHero, setPastHero] = useState(false);
  const [atFooter, setAtFooter] = useState(false);

  useEffect(() => {
    const hero = document.getElementById('showcase-hero');
    const footer = document.querySelector('.product-footer');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === hero) setPastHero(!entry.isIntersecting && entry.boundingClientRect.top < 0);
        if (entry.target === footer) setAtFooter(entry.isIntersecting);
      }
    });
    if (hero) observer.observe(hero);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const shown = pastHero && !atFooter;
  const enrolls = Boolean(data.enrollment?.length);
  return <div className={shown ? 'showcase-sticky is-shown' : 'showcase-sticky'} data-testid="home-sticky-cta"
    role="region" aria-label={t('sticky.label')} inert={!shown}>
    {enrolls && <EnrollAction data={data} className="product-button product-button-glow" />}
    <SignInAction className={enrolls ? 'product-button product-button-ghost' : 'product-button product-button-glow'} />
  </div>;
}
