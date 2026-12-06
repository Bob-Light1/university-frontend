/**
 * @file SignInOnly.jsx
 * @description The whole home page when the establishment chose sign-in only —
 * also the fallback when the showcase cannot be read (fail closed).
 */
import SignInAction from './SignInAction';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function SignInOnly({ institutionName }) {
  const { t } = useAppTranslation('home');
  return <div className="product-home showcase-signin" data-testid="product-home" data-mode="login">
    <section className="product-container" aria-labelledby="signin-title">
      <h1 id="signin-title">{institutionName ? t('signIn.title', { institution: institutionName }) : t('signIn.titleNoName')}</h1>
      <p className="product-lead">{t('signIn.body')}</p>
      <SignInAction className="product-button" testId="home-sign-in" />
    </section>
  </div>;
}
