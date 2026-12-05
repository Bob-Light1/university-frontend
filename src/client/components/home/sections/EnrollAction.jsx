/**
 * @file EnrollAction.jsx
 * @description The "Enroll my child" action, wherever the showcase can send it:
 * one campus portal, the campus list, or a choice of campus portals.
 */
import { ArrowForward } from '@mui/icons-material';
import { enrollmentTarget } from '../showcaseModel';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function EnrollAction({ data, className = 'product-button', testId }) {
  const { t } = useAppTranslation('home');
  const target = enrollmentTarget(data);
  if (!target) return null;
  if (target.href) {
    return <a className={className} href={target.href} data-testid={testId}
      {...(target.external && { rel: 'noopener' })}>{t('hero.enroll')}<ArrowForward fontSize="small" /></a>;
  }
  return <details className="showcase-enroll-choices" data-testid={testId}>
    <summary className={className}>{t('hero.enroll')}<ArrowForward fontSize="small" /></summary>
    <ul aria-label={t('hero.enrollChoose')}>
      {target.choices.map((choice) => <li key={choice.url}><a href={choice.url} rel="noopener">{choice.name}</a></li>)}
    </ul>
  </details>;
}
