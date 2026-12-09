/**
 * @file ActivateAccount.jsx
 * @description Public account-activation page, under the deployment's branding
 * and the night "vault" shared with administrator sign-in (EntrySky): the first
 * screen a new parent, student or teacher sees, in their own language.
 *
 *   Two modes:
 *     - link mode    : URL = /activate/:token — the token is validated on mount,
 *                      then the user only chooses a password.
 *     - offline mode : URL = /activate (no token) — the user supplies their
 *                      identifier (username / email / matricule) + the short code
 *                      handed over by an administrator, then chooses a password.
 *
 *   On success the user is redirected to /login.
 */
import { useEffect, useState }            from 'react';
import { useParams, useNavigate }         from 'react-router-dom';
import { useFormik }                      from 'formik';
import {
  Box, Paper, Stack, Typography, Button,
  FormControl, InputLabel, OutlinedInput,
  InputAdornment, IconButton, FormHelperText,
  CircularProgress, Snackbar, Alert,
} from '@mui/material';
import {
  LockOutlined, Visibility, VisibilityOff,
  PersonOutline, VpnKeyOutlined, CheckCircleOutline,
} from '@mui/icons-material';

import Brand from '../../../components/shared/Brand';
import EntrySky from '../entry/EntrySky';
import { usePublicIdentity } from '../../../context/ShowcaseContext';
import { useAppTranslation } from '../../../hooks/useAppTranslation';
import { inspectActivationToken, activateAccount } from '../../../services/accountService';
import { activateLinkSchema, activateCodeSchema }  from '../../../yupSchema/activateSchema';

export default function ActivateAccount() {
  const { token }  = useParams();
  const navigate   = useNavigate();
  const linkMode   = Boolean(token);
  const identity   = usePublicIdentity();
  const { t }      = useAppTranslation(['auth', 'common']);

  const [checking, setChecking]   = useState(linkMode);
  const [tokenValid, setTokenVal] = useState(!linkMode);
  const [greeting, setGreeting]   = useState('');
  const [showPw, setShowPw]       = useState(false);
  const [snack, setSnack]         = useState({ open: false, severity: 'error', message: '' });

  const notify = (severity, message) => setSnack({ open: true, severity, message });

  // Link mode: validate the token before showing the form.
  useEffect(() => {
    if (!linkMode) return;
    let active = true;
    (async () => {
      try {
        const { data } = await inspectActivationToken(token);
        if (!active) return;
        setTokenVal(true);
        setGreeting(data?.data?.firstName || '');
      } catch {
        if (active) setTokenVal(false);
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => { active = false; };
  }, [linkMode, token]);

  const formik = useFormik({
    initialValues: linkMode
      ? { password: '', confirmPassword: '' }
      : { identifier: '', code: '', password: '', confirmPassword: '' },
    validationSchema: linkMode ? activateLinkSchema : activateCodeSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        const payload = linkMode
          ? { token, password: values.password }
          : { identifier: values.identifier.trim(), code: values.code.trim(), password: values.password };
        await activateAccount(payload);
        notify('success', t('activate.success'));
        setTimeout(() => navigate('/login'), 1600);
      } catch (err) {
        const message =
          err?.response?.data?.message ||
          err?.response?.data?.errors?.[0]?.message ||
          t('activate.failed');
        notify('error', message);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const fieldError = (name) => formik.touched[name] && Boolean(formik.errors[name]);
  const fieldHelp  = (name) => (formik.touched[name] && formik.errors[name]) || ' ';

  // ── Loading / invalid-token states (link mode) ──────────────────────────────
  if (checking) {
    return (
      <EntryShell>
        <Paper elevation={3} sx={{ ...cardSx, p: 4, textAlign: 'center' }}>
          <CircularProgress />
          <Typography sx={{ mt: 2 }} color="text.secondary">{t('activate.validating')}</Typography>
        </Paper>
      </EntryShell>
    );
  }

  if (linkMode && !tokenValid) {
    return (
      <EntryShell>
        <Paper elevation={3} sx={{ ...cardSx, p: 4, textAlign: 'center' }}>
          <Typography variant="h6" component="h1" gutterBottom>{t('activate.invalidTitle')}</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>{t('activate.invalidBody')}</Typography>
          <Button variant="outlined" onClick={() => navigate('/activate')}>{t('activate.useCode')}</Button>
        </Paper>
      </EntryShell>
    );
  }

  // ── Form ─────────────────────────────────────────────────────────────────────
  return (
    <EntryShell>
      <Paper elevation={3} sx={{ ...cardSx, p: { xs: 3, sm: 4 } }}>
        <Stack spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <Brand name={identity.name} product={identity.product} />
          <CheckCircleOutline color="primary" sx={{ fontSize: 44 }} />
          <Typography variant="h5" component="h1" fontWeight={700} textAlign="center">{t('activate.title')}</Typography>
          <Typography color="text.secondary" textAlign="center">
            {greeting ? t('activate.greeting', { name: greeting }) : t('activate.lead')}
          </Typography>
        </Stack>

        <form onSubmit={formik.handleSubmit} noValidate>
          <Stack spacing={2}>
            {!linkMode && (
              <>
                <FormControl variant="outlined" error={fieldError('identifier')} fullWidth>
                  <InputLabel htmlFor="identifier">{t('activate.identifier')}</InputLabel>
                  <OutlinedInput
                    id="identifier"
                    name="identifier"
                    label={t('activate.identifier')}
                    autoComplete="username"
                    value={formik.values.identifier}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    startAdornment={<InputAdornment position="start"><PersonOutline /></InputAdornment>}
                  />
                  <FormHelperText>{fieldHelp('identifier')}</FormHelperText>
                </FormControl>

                <FormControl variant="outlined" error={fieldError('code')} fullWidth>
                  <InputLabel htmlFor="code">{t('activate.code')}</InputLabel>
                  <OutlinedInput
                    id="code"
                    name="code"
                    label={t('activate.code')}
                    autoComplete="one-time-code"
                    value={formik.values.code}
                    onChange={(e) => formik.setFieldValue('code', e.target.value.toUpperCase())}
                    onBlur={formik.handleBlur}
                    startAdornment={<InputAdornment position="start"><VpnKeyOutlined /></InputAdornment>}
                  />
                  <FormHelperText>{fieldHelp('code')}</FormHelperText>
                </FormControl>
              </>
            )}

            <FormControl variant="outlined" error={fieldError('password')} fullWidth>
              <InputLabel htmlFor="password">{t('activate.newPassword')}</InputLabel>
              <OutlinedInput
                id="password"
                name="password"
                type={showPw ? 'text' : 'password'}
                label={t('activate.newPassword')}
                autoComplete="new-password"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startAdornment={<InputAdornment position="start"><LockOutlined /></InputAdornment>}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPw((v) => !v)} edge="end"
                      aria-label={showPw ? t('common:a11y.hidePassword') : t('common:a11y.showPassword')}>
                      {showPw ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                }
              />
              <FormHelperText>{fieldHelp('password')}</FormHelperText>
            </FormControl>

            <FormControl variant="outlined" error={fieldError('confirmPassword')} fullWidth>
              <InputLabel htmlFor="confirmPassword">{t('activate.confirmPassword')}</InputLabel>
              <OutlinedInput
                id="confirmPassword"
                name="confirmPassword"
                type={showPw ? 'text' : 'password'}
                label={t('activate.confirmPassword')}
                autoComplete="new-password"
                value={formik.values.confirmPassword}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startAdornment={<InputAdornment position="start"><LockOutlined /></InputAdornment>}
              />
              <FormHelperText>{fieldHelp('confirmPassword')}</FormHelperText>
            </FormControl>

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={formik.isSubmitting}
              startIcon={formik.isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
              sx={{ py: 1.5, borderRadius: 2, fontWeight: 700, textTransform: 'none', fontSize: '1rem' }}
            >
              {formik.isSubmitting ? t('activate.submitting') : t('activate.submit')}
            </Button>
          </Stack>
        </form>
      </Paper>

      <Snackbar
        open={snack.open}
        autoHideDuration={5000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity={snack.severity} onClose={() => setSnack((s) => ({ ...s, open: false }))}>
          {snack.message}
        </Alert>
      </Snackbar>
    </EntryShell>
  );
}

/** The card rising under the vault's core. */
const cardSx = { width: '100%', borderRadius: 4, boxShadow: '0 34px 80px -34px rgba(0,0,0,0.6)' };

/** The vault: night page, ambient constellation, the card in its light. */
function EntryShell({ children }) {
  return (
    <Box className="entry-page is-vault is-activate" sx={{
      '& *, & *::before, & *::after': {
        '@media (prefers-reduced-motion: reduce)': { animation: 'none !important', transition: 'none !important' },
      },
    }}>
      <EntrySky variant="full" />
      <Box className="entry-body">{children}</Box>
    </Box>
  );
}
