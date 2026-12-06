/**
 * @file ShowcaseTextsDrawer.jsx
 * @description Establishment-written texts of the home page, one language at a
 * time. An empty field keeps the standard text, translated in every language;
 * a language without its own text falls back to the default locale (server
 * rule — the preview shows its effect). Edits stay in the draft until saved.
 */
import {
  Drawer, Box, Stack, Typography, TextField, MenuItem, Button, IconButton, Divider,
} from '@mui/material';
import { Close } from '@mui/icons-material';
import { SHOWCASE_COPY_LIMITS } from '../../../config/showcaseConstants';
import { useAppTranslation } from '../../../hooks/useAppTranslation';
import { useLanguage } from '../../../hooks/useLanguage';
import { RTL_LANGUAGES } from '../../../i18n/i18n';
import { COPY_KEYS } from './showcaseDraft';

/** Body texts get several lines; titles one. */
const MULTILINE = Object.freeze({ heroBody: 4, closingBody: 3 });

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {string} props.locale — language being edited (shared with the preview)
 * @param {(locale: string) => void} props.onLocaleChange
 * @param {object} props.copy — draft copy `{ locale: { key: text } }`
 * @param {(locale: string, key: string, text: string) => void} props.onChange
 */
export default function ShowcaseTextsDrawer({ open, onClose, locale, onLocaleChange, copy, onChange }) {
  const { t } = useAppTranslation('admin');
  const { supportedLangs, languageMeta } = useLanguage();
  const dir = RTL_LANGUAGES.includes(locale) ? 'rtl' : 'ltr';

  return <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { sx: { width: { xs: '100%', sm: 480 } } } }}>
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.5, minHeight: '100%' }}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Typography variant="h6" fontWeight={700} sx={{ flex: 1 }}>{t('showcase.texts.drawerTitle')}</Typography>
        <IconButton onClick={onClose} aria-label={t('showcase.texts.done')}><Close /></IconButton>
      </Stack>
      <Typography variant="body2" color="text.secondary">{t('showcase.texts.body')}</Typography>
      <TextField select data-testid="showcase-texts-locale" label={t('showcase.texts.locale')} value={locale} onChange={(event) => onLocaleChange(event.target.value)}>
        {supportedLangs.map((code) => <MenuItem key={code} value={code}>{languageMeta[code].nativeName}</MenuItem>)}
      </TextField>
      <Divider />
      {COPY_KEYS.map((key) => {
        const value = copy[locale]?.[key] ?? '';
        const max = SHOWCASE_COPY_LIMITS[key];
        const length = value.trim().length;
        const tooLong = length > max;
        return <TextField
          key={`${locale}-${key}`}
          data-testid={`showcase-text-${key}`}
          label={t(`showcase.texts.${key}`)}
          value={value}
          onChange={(event) => onChange(locale, key, event.target.value)}
          multiline={Boolean(MULTILINE[key])}
          minRows={MULTILINE[key]}
          placeholder={t('showcase.texts.standard')}
          error={tooLong}
          helperText={tooLong ? t('showcase.texts.tooLong', { max }) : t('showcase.texts.counter', { count: length, max })}
          slotProps={{ htmlInput: { lang: locale, dir }, inputLabel: { shrink: true } }}
        />;
      })}
      <Box sx={{ flex: 1 }} />
      <Button variant="contained" data-testid="showcase-texts-done" onClick={onClose}>{t('showcase.texts.done')}</Button>
    </Box>
  </Drawer>;
}
