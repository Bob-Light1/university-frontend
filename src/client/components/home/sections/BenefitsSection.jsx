/**
 * @file BenefitsSection.jsx
 * @description What a family concretely gets. Each claim is a feature the
 * platform delivers today; nothing aspirational (no online payment, no absence
 * alert, no WhatsApp guarantee) — those depend on the campus's configuration.
 *
 * Laid out as a bento grid: each card carries a coded micro-scene, a light
 * that follows the pointer, and starts its scene when the grid enters the view
 * (looping scenes run only while the grid is on screen).
 */
import { useRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { NotificationsActiveOutlined, AlarmOutlined, ReceiptLongOutlined, CalendarMonthOutlined, FolderSharedOutlined, TranslateOutlined } from '@mui/icons-material';
import Reveal from './Reveal';
import BenefitVisual from './BenefitVisual';
import { useSeen, useSpotlight } from '../effects';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

const BENEFITS = [
  ['results', NotificationsActiveOutlined],
  ['reminders', AlarmOutlined],
  ['receipts', ReceiptLongOutlined],
  ['timetable', CalendarMonthOutlined],
  ['documents', FolderSharedOutlined],
  ['languages', TranslateOutlined],
];

export default function BenefitsSection() {
  const { t } = useAppTranslation('home');
  const grid = useRef(null);
  const seen = useSeen(grid, 0.15);
  const live = useInView(grid, { amount: 0 });
  const reduced = useReducedMotion();
  useSpotlight(grid, '.bento-card');
  const state = [seen || reduced ? 'is-seen' : '', live ? 'is-live' : ''].filter(Boolean).join(' ');
  return <Reveal className="product-section product-container" id="benefits" aria-labelledby="benefits-title">
    <div className="product-section-heading">
      <div><span className="product-eyebrow">{t('benefits.eyebrow')}</span><h2 id="benefits-title">{t('benefits.title')}</h2></div>
      <p>{t('benefits.body')}</p>
    </div>
    <ul ref={grid} className={`product-features showcase-bento ${state}`.trim()}>
      {BENEFITS.map((benefit) => {
        const [key, Icon] = benefit;
        return <li className={`product-feature bento-card bento-${key}`} key={key}>
          <BenefitVisual benefit={key} />
          <div className="bento-text">
            <span className="product-feature-icon"><Icon /></span>
            <h3>{t(`benefits.${key}.title`)}</h3>
            <p>{t(`benefits.${key}.body`)}</p>
          </div>
        </li>;
      })}
    </ul>
  </Reveal>;
}
