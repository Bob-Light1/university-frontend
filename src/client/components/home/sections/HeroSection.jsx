/**
 * @file HeroSection.jsx
 * @description Opening of the institution showcase: who the school is, what a
 * family gets, and the two actions that matter — enroll a child, or sign in.
 */
import { Check } from '@mui/icons-material';
import Reveal from './Reveal';
import CustomText from './CustomText';
import EnrollAction from './EnrollAction';
import SignInAction from './SignInAction';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function HeroSection({ data }) {
  const { t } = useAppTranslation('home');
  const name = data.institutionName;
  return <Reveal className="product-container showcase-hero" aria-labelledby="showcase-title">
    <span className="product-eyebrow"><span />{t('hero.eyebrow')}</span>
    <CustomText as="h1" id="showcase-title" data={data} copyKey="heroTitle"
      fallback={name ? t('hero.title', { institution: name }) : t('hero.titleNoName')} />
    <CustomText className="product-lead" data={data} copyKey="heroBody" fallback={t('hero.body')} />
    <div className="product-actions">
      <EnrollAction data={data} testId="home-primary" />
      <SignInAction testId="home-sign-in" className={data.enrollment?.length ? 'product-text-link' : 'product-button'} />
    </div>
    <ul className="product-hero-notes" aria-label={t('hero.notesLabel')}>
      {['notePortal', 'noteLanguages', 'noteSecure'].map((key) => <li key={key}><Check fontSize="small" />{t(`hero.${key}`)}</li>)}
    </ul>
  </Reveal>;
}
