/**
 * @file TrustSection.jsx
 * @description How the platform protects a family's data — only guarantees the
 * code enforces (campus and role isolation, revocable sessions, lockout after
 * repeated failures, controlled and recorded permanent deletion). No hosting
 * claim: where the data lives is a per-deployment decision.
 */
import { LockOutlined, DevicesOutlined, GppGoodOutlined, FactCheckOutlined } from '@mui/icons-material';
import Reveal from './Reveal';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

const GUARANTEES = [['isolation', LockOutlined], ['sessions', DevicesOutlined], ['lockout', GppGoodOutlined], ['deletion', FactCheckOutlined]];

export default function TrustSection() {
  const { t } = useAppTranslation('home');
  return <Reveal className="product-roles showcase-trust" aria-labelledby="trust-title">
    <div className="product-container product-roles-inner">
      <div><span className="product-eyebrow">{t('trust.eyebrow')}</span><h2 id="trust-title">{t('trust.title')}</h2><p>{t('trust.body')}</p></div>
      <ul className="product-role-list">
        {GUARANTEES.map((guarantee) => {
          const [key, Icon] = guarantee;
          return <li key={key}><Icon aria-hidden="true" /><div><h3>{t(`trust.${key}.title`)}</h3><p>{t(`trust.${key}.body`)}</p></div></li>;
        })}
      </ul>
    </div>
  </Reveal>;
}
