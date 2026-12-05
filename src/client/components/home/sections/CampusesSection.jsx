/**
 * @file CampusesSection.jsx
 * @description The establishment's active campuses, each with the portal action
 * its offer allows: enroll (portal open), visit (portal frozen) or none.
 */
import { ApartmentOutlined, ArrowOutward, PlaceOutlined } from '@mui/icons-material';
import { useState } from 'react';
import Reveal from './Reveal';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';
import { PORTAL_ACTION } from '../../../../config/showcaseConstants';

/** A campus picture that falls back to an icon when it cannot be loaded. */
function CampusVisual({ url }) {
  const [failed, setFailed] = useState(false);
  return url && !failed
    ? <img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    : <ApartmentOutlined aria-hidden="true" />;
}

export default function CampusesSection({ campuses }) {
  const { t } = useAppTranslation('home');
  return <Reveal className="product-section product-container" id="campuses" aria-labelledby="campuses-title">
    <div className="product-section-heading">
      <div><span className="product-eyebrow">{t('campuses.eyebrow')}</span><h2 id="campuses-title">{t('campuses.title')}</h2></div>
      <p>{t('campuses.body')}</p>
    </div>
    <ul className="showcase-campuses">
      {campuses.map((campus) => {
        const place = [campus.city, campus.country].filter(Boolean).join(', ');
        return <li key={`${campus.name}|${place}`}>
          <span className="showcase-campus-visual"><CampusVisual url={campus.logoUrl} /></span>
          <div>
            <h3>{campus.name}</h3>
            {place && <p><PlaceOutlined fontSize="small" aria-hidden="true" />{place}</p>}
          </div>
          {campus.portal && <a className={campus.portal.action === PORTAL_ACTION.ENROLL ? 'product-button product-button-small' : 'product-text-link'}
            href={campus.portal.url} rel="noopener"
            aria-label={`${t(`campuses.${campus.portal.action}`)} — ${campus.name}`}>
            {t(`campuses.${campus.portal.action}`)}<ArrowOutward fontSize="small" />
          </a>}
        </li>;
      })}
    </ul>
  </Reveal>;
}
