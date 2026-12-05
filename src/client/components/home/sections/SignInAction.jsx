/**
 * @file SignInAction.jsx
 * @description "Sign in", or "Go to my space" for a visitor who already is.
 */
import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ArrowForward, LoginOutlined } from '@mui/icons-material';
import { AuthContext } from '../../../../context/AuthContext';
import { roleHome } from '../../../../config/roleHome';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

/** Where a signed-in visitor's space is, or null for an anonymous visitor. */
// eslint-disable-next-line react-refresh/only-export-components
export function useOwnSpace() {
  const user = useContext(AuthContext)?.user;
  return roleHome(user);
}

export default function SignInAction({ className = 'product-text-link', testId }) {
  const { t } = useAppTranslation('home');
  const space = useOwnSpace();
  return space
    ? <Link className={className} to={space} data-testid={testId}>{t('hero.mySpace')}<ArrowForward fontSize="small" /></Link>
    : <Link className={className} to="/login" data-testid={testId}><LoginOutlined fontSize="small" />{t('hero.signIn')}</Link>;
}
