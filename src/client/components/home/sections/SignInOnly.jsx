/**
 * @file SignInOnly.jsx
 * @description The whole home page when the establishment chose sign-in only —
 * also the fallback when the showcase cannot be read (fail closed). The same
 * night band as the full showcase, with the constellation but no campus data.
 */
import SignInAction from './SignInAction';
import Hero3D from '../hero3d/Hero3D';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function SignInOnly({ institutionName }) {
  const { t } = useAppTranslation('home');
  return <div className="product-home showcase-signin" data-testid="product-home" data-mode="login">
    <section className="showcase-hero showcase-hero-signin" aria-labelledby="signin-title">
      <Hero3D campusCount={0} />
      <div className="product-container showcase-hero-inner">
        <h1 id="signin-title">{institutionName ? t('signIn.title', { institution: institutionName }) : t('signIn.titleNoName')}</h1>
        <p className="product-lead">{t('signIn.body')}</p>
        <SignInAction className="product-button product-button-glow" testId="home-sign-in" />
      </div>
    </section>
  </div>;
}
