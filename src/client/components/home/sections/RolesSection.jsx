/**
 * @file RolesSection.jsx
 * @description "A space for everyone": what each signed-in role finds, as an
 * accessible tab list (arrow keys, Home/End) with a coded miniature per role.
 */
import { useRef, useState } from 'react';
import { Check } from '@mui/icons-material';
import Reveal from './Reveal';
import RoleIllustration from './RoleIllustration';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';
import { useLanguage } from '../../../../hooks/useLanguage';

const ROLES = ['parent', 'student', 'teacher', 'partner'];

export default function RolesSection() {
  const { t } = useAppTranslation('home');
  const { isRTL } = useLanguage();
  const [active, setActive] = useState(ROLES[0]);
  const tabs = useRef({});

  const move = (event) => {
    const index = ROLES.indexOf(active);
    const step = { ArrowRight: isRTL ? -1 : 1, ArrowLeft: isRTL ? 1 : -1 }[event.key];
    let next = null;
    if (step) next = ROLES[(index + step + ROLES.length) % ROLES.length];
    else if (event.key === 'Home') next = ROLES[0];
    else if (event.key === 'End') next = ROLES[ROLES.length - 1];
    if (!next) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return <Reveal className="product-section product-container showcase-roles" id="spaces" aria-labelledby="spaces-title">
    <div className="product-section-heading">
      <div><span className="product-eyebrow">{t('roles.eyebrow')}</span><h2 id="spaces-title">{t('roles.title')}</h2></div>
      <p>{t('roles.body')}</p>
    </div>
    <div className="showcase-tabs" role="tablist" aria-label={t('roles.tabsLabel')} onKeyDown={move}>
      {ROLES.map((role) => <button key={role} type="button" role="tab" id={`role-tab-${role}`}
        ref={(node) => { tabs.current[role] = node; }}
        aria-selected={active === role} aria-controls={`role-panel-${role}`} tabIndex={active === role ? 0 : -1}
        onClick={() => setActive(role)}>{t(`roles.${role}.tab`)}</button>)}
    </div>
    <div className="showcase-role-panel" role="tabpanel" id={`role-panel-${active}`} aria-labelledby={`role-tab-${active}`}>
      <div>
        <h3>{t(`roles.${active}.title`)}</h3>
        <p>{t(`roles.${active}.body`)}</p>
        <ul>{[0, 1, 2].map((index) => <li key={index}><Check fontSize="small" />{t(`roles.${active}.points.${index}`)}</li>)}</ul>
      </div>
      <RoleIllustration role={active} />
    </div>
  </Reveal>;
}
