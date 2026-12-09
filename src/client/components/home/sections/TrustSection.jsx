/**
 * @file TrustSection.jsx
 * @description How the platform protects a family's data — only guarantees the
 * code enforces (campus and role isolation, revocable sessions, lockout after
 * repeated failures, controlled and recorded permanent deletion). No hosting
 * claim: where the data lives is a per-deployment decision.
 *
 * Presented as a night "vault" band: a shield whose lines draw themselves when
 * the band enters the view, beside the four guarantees.
 */
import { useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { LockOutlined, DevicesOutlined, GppGoodOutlined, FactCheckOutlined } from '@mui/icons-material';
import Reveal from './Reveal';
import { useSeen } from '../effects';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

const GUARANTEES = [['isolation', LockOutlined], ['sessions', DevicesOutlined], ['lockout', GppGoodOutlined], ['deletion', FactCheckOutlined]];

/** Decorative shield: outline, inner ring and a check, drawn stroke by stroke. */
function VaultShield() {
  return <svg className="showcase-shield" viewBox="0 0 120 140" aria-hidden="true" focusable="false">
    <path pathLength="1" d="M60 6 108 24v38c0 33-20 58-48 72C32 120 12 95 12 62V24Z" />
    <path pathLength="1" d="M60 22 94 35v27c0 24-14 42-34 53C40 104 26 86 26 62V35Z" />
    <path pathLength="1" className="is-check" d="M42 68 55 81 80 54" />
  </svg>;
}

export default function TrustSection() {
  const { t } = useAppTranslation('home');
  const band = useRef(null);
  const seen = useSeen(band, 0.3);
  const reduced = useReducedMotion();
  return <Reveal className={`product-roles showcase-trust${seen || reduced ? ' is-seen' : ''}`} aria-labelledby="trust-title">
    <div className="product-container product-roles-inner" ref={band}>
      <div className="showcase-trust-intro">
        <VaultShield />
        <span className="product-eyebrow">{t('trust.eyebrow')}</span><h2 id="trust-title">{t('trust.title')}</h2><p>{t('trust.body')}</p>
      </div>
      <ul className="product-role-list">
        {GUARANTEES.map((guarantee) => {
          const [key, Icon] = guarantee;
          return <li key={key}><Icon aria-hidden="true" /><div><h3>{t(`trust.${key}.title`)}</h3><p>{t(`trust.${key}.body`)}</p></div></li>;
        })}
      </ul>
    </div>
  </Reveal>;
}
