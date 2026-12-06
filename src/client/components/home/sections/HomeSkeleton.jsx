/**
 * @file HomeSkeleton.jsx
 * @description Neutral placeholder while the showcase loads: no platform or
 * institution content is drawn before the server says which mode applies.
 */
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function HomeSkeleton() {
  const { t } = useAppTranslation('home');
  return <div className="product-home showcase-skeleton" aria-busy="true" data-testid="product-home-loading">
    <section className="product-container"><span className="product-sr-only">{t('loading')}</span>
      <div /><div /><div />
    </section>
  </div>;
}
