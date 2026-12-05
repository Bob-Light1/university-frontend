/**
 * @file FiguresSection.jsx
 * @description Institution-wide figures the ADMIN chose to publish. The server
 * already floors them and withholds any below its threshold; this only formats.
 */
import Reveal from './Reveal';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';
import { SHOWCASE_FIGURES } from '../../../../config/showcaseConstants';

export default function FiguresSection({ data }) {
  const { t, i18n } = useAppTranslation('home');
  const format = new Intl.NumberFormat(i18n.language);
  const shown = SHOWCASE_FIGURES.filter((key) => data.figures?.[key]);
  if (!shown.length) return null;
  return <Reveal className="showcase-figures" aria-label={t('figures.label')}>
    <dl className="product-container">
      {shown.map((key) => {
        const { value, approximate } = data.figures[key];
        const text = format.format(value);
        return <div key={key}><dt>{t(`figures.${key}`)}</dt><dd>{approximate ? t('figures.atLeast', { value: text }) : text}</dd></div>;
      })}
    </dl>
  </Reveal>;
}
