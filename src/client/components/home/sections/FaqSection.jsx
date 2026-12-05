/**
 * @file FaqSection.jsx
 * @description The questions families actually ask before signing in.
 */
import Reveal from './Reveal';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

const QUESTIONS = ['access', 'languages', 'privacy', 'enroll', 'forgot'];

export default function FaqSection() {
  const { t } = useAppTranslation('home');
  return <Reveal className="product-section product-container product-faq" id="faq" aria-labelledby="faq-title">
    <div><span className="product-eyebrow">{t('faq.eyebrow')}</span><h2 id="faq-title">{t('faq.title')}</h2><p>{t('faq.body')}</p></div>
    <div>{QUESTIONS.map((key) => <details key={key}><summary>{t(`faq.${key}.q`)}<span aria-hidden="true">+</span></summary><p>{t(`faq.${key}.a`)}</p></details>)}</div>
  </Reveal>;
}
