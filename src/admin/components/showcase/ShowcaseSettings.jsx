/**
 * @file ShowcaseSettings.jsx
 * @description ADMIN configuration of the public home page — the institution
 * showcase (backend docs/architecture/INSTITUTION_SHOWCASE.md).
 *
 *   GET   /admin/showcase          configuration in force + revision
 *   PATCH /admin/showcase          audited save, quoting the revision read
 *   POST  /admin/showcase/preview  payload for the draft, nothing stored
 *
 * Only the platform operator changes this page: an establishment (for example
 * one holding a perpetual licence) asks, the operator applies. Edits stay in a
 * draft, previewed live, until "Save". A 409 means someone else saved in
 * between: the screen offers to reload instead of overwriting their change.
 * Saved changes reach visitors within about five minutes (server and HTTP
 * caches); the screen says so rather than letting the operator think it failed.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Stack, Typography, Paper, Button, Alert, AlertTitle, RadioGroup, Radio, FormControlLabel,
  Switch, Checkbox, FormGroup, TextField, MenuItem, Chip, Skeleton, Snackbar, Divider, Grid,
} from '@mui/material';
import { EditNoteOutlined, SaveOutlined, UndoOutlined } from '@mui/icons-material';
import { getShowcaseConfig, updateShowcaseConfig } from '../../../services/showcaseService';
import {
  SHOWCASE_MODE, SHOWCASE_SECTIONS, SHOWCASE_FIGURES, SHOWCASE_REVISION_CONFLICT,
} from '../../../config/showcaseConstants';
import { BRAND } from '../../../config/brand';
import { fDateTime } from '../../../utils/dateFormat';
import { useAppTranslation } from '../../../hooks/useAppTranslation';
import { useLanguage } from '../../../hooks/useLanguage';
import { draftFrom, isDirty, toPatch, tooLongTexts, textCounts } from './showcaseDraft';
import ShowcaseTextsDrawer from './ShowcaseTextsDrawer';
import ShowcasePreviewPane from './ShowcasePreviewPane';

/** The ten ERP locales use `zh-CN`; i18next may report `zh`. */
const erpLocale = (language) => {
  const base = String(language || 'en').split('-')[0];
  return base === 'zh' ? 'zh-CN' : base;
};

export default function ShowcaseSettings() {
  const { t } = useAppTranslation('admin');
  const { language, languageMeta, supportedLangs } = useLanguage();
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [refused, setRefused] = useState([]);
  const [notice, setNotice] = useState('');
  const [textsOpen, setTextsOpen] = useState(false);
  const [locale, setLocale] = useState(() => erpLocale(language));

  const load = useCallback(() => getShowcaseConfig().then((config) => {
    setSaved(config);
    setDraft(draftFrom(config));
    setLoadError(false);
    setConflict(false);
    setRefused([]);
  }, () => setLoadError(true)), []);

  useEffect(() => { load(); }, [load]);

  const dirty = isDirty(saved, draft);
  const invalid = useMemo(() => (draft ? tooLongTexts(draft) : []), [draft]);
  const patch = useMemo(() => (saved && draft ? toPatch(saved, draft) : null), [saved, draft]);

  // Leaving with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (update) => setDraft((current) => ({ ...current, ...update(current) }));
  const setText = (textLocale, key, text) => change((current) => ({
    copy: { ...current.copy, [textLocale]: { ...(current.copy[textLocale] ?? {}), [key]: text } },
  }));

  async function save() {
    setSaving(true);
    setRefused([]);
    try {
      const config = await updateShowcaseConfig(patch);
      setSaved(config);
      setDraft(draftFrom(config));
      setNotice(t('showcase.saved'));
    } catch (error) {
      const status = error.response?.status;
      if (status === 409 && error.response?.data?.errors?.code === SHOWCASE_REVISION_CONFLICT) setConflict(true);
      else if (status === 400 && Array.isArray(error.response?.data?.errors)) setRefused(error.response.data.errors);
      else setNotice(error.response?.data?.message || t('showcase.saveError'));
    } finally {
      setSaving(false);
    }
  }

  if (loadError) {
    return <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Alert severity="error" action={<Button color="inherit" onClick={load}>{t('showcase.retry')}</Button>}>{t('showcase.loadError')}</Alert>
    </Box>;
  }
  if (!draft) {
    return <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Skeleton variant="text" width={320} height={44} />
      <Skeleton variant="rounded" height={420} sx={{ mt: 2 }} />
    </Box>;
  }

  const login = draft.mode === SHOWCASE_MODE.LOGIN;
  const counts = textCounts(draft);

  return <Box sx={{ p: { xs: 2, md: 3 } }} data-testid="showcase-settings">
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'flex-start' }} sx={{ mb: 2 }}>
      <Box sx={{ flex: 1 }}>
        <Typography variant="h5" fontWeight={800}>{t('showcase.title')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 720 }}>{t('showcase.subtitle')}</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          {saved.updatedAt
            ? t('showcase.lastSaved', { date: fDateTime(saved.updatedAt), revision: saved.revision })
            : t('showcase.neverSaved')}
        </Typography>
      </Box>
      <Stack direction="row" spacing={1}>
        <Button startIcon={<UndoOutlined />} disabled={!dirty || saving} onClick={() => setDraft(draftFrom(saved))}>{t('showcase.discard')}</Button>
        <Button variant="contained" data-testid="showcase-save" startIcon={<SaveOutlined />}
          disabled={!dirty || saving || invalid.length > 0 || conflict} onClick={save}>
          {saving ? t('showcase.saving') : t('showcase.save')}
        </Button>
      </Stack>
    </Stack>

    <Alert severity="info" sx={{ mb: 2 }}>{t('showcase.propagation')}</Alert>
    {conflict && <Alert severity="warning" sx={{ mb: 2 }} data-testid="showcase-conflict"
      action={<Button color="inherit" onClick={load}>{t('showcase.reload')}</Button>}>
      {t('showcase.conflict')}
    </Alert>}
    {refused.length > 0 && <Alert severity="error" sx={{ mb: 2 }}>
      <AlertTitle>{t('showcase.refused')}</AlertTitle>
      {refused.map((error) => <div key={error.field}>{error.field} — {error.message}</div>)}
    </Alert>}

    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, lg: 5 }}>
        <Stack spacing={2.5}>
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>{t('showcase.mode.title')}</Typography>
            <RadioGroup value={draft.mode} onChange={(event) => change(() => ({ mode: event.target.value }))}>
              {Object.values(SHOWCASE_MODE).map((mode) => <FormControlLabel
                key={mode} value={mode} control={<Radio />} data-testid={`showcase-mode-${mode}`} sx={{ alignItems: 'flex-start', mb: 1 }}
                label={<Box sx={{ pt: 1 }}>
                  <Typography variant="body2" fontWeight={650}>{t(`showcase.mode.${mode}.label`)}</Typography>
                  <Typography variant="caption" color="text.secondary">{t(`showcase.mode.${mode}.body`, { product: BRAND.name })}</Typography>
                </Box>} />)}
            </RadioGroup>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>{t('showcase.sections.title')}</Typography>
            {login && <Typography variant="caption" color="text.secondary">{t('showcase.sections.loginHint')}</Typography>}
            <FormGroup sx={{ mt: 1 }}>
              {SHOWCASE_SECTIONS.map((section) => <Box key={section}>
                <FormControlLabel
                  disabled={login}
                  control={<Switch checked={draft.sections[section]} data-testid={`showcase-section-${section}`}
                    onChange={(event) => change((current) => ({ sections: { ...current.sections, [section]: event.target.checked } }))} />}
                  label={t(`showcase.sections.${section}`)} />
                {section === 'figures' && draft.sections.figures && !login && <Box sx={{ pb: 1, paddingInlineStart: 6 }}>
                  <FormGroup row>
                    {SHOWCASE_FIGURES.map((key) => <FormControlLabel key={key} label={t(`showcase.figures.${key}`)}
                      control={<Checkbox size="small" checked={draft.figureKeys.includes(key)} onChange={(event) => change((current) => ({
                        figureKeys: event.target.checked ? [...current.figureKeys, key] : current.figureKeys.filter((item) => item !== key),
                      }))} />} />)}
                  </FormGroup>
                  <Typography variant="caption" color="text.secondary">{t('showcase.figures.hint')}</Typography>
                </Box>}
              </Box>)}
            </FormGroup>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>{t('showcase.texts.title')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>{t('showcase.texts.summary')}</Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
              {counts.length
                ? counts.map(([textLocale, count]) => <Chip key={textLocale} size="small" variant="outlined"
                  label={`${languageMeta[textLocale]?.nativeName ?? textLocale} · ${t('showcase.texts.count', { count })}`}
                  onClick={() => { setLocale(textLocale); setTextsOpen(true); }} />)
                : <Typography variant="caption" color="text.secondary">{t('showcase.texts.none')}</Typography>}
            </Stack>
            {invalid.length > 0 && <Alert severity="error" sx={{ mb: 2 }}>{t('showcase.texts.invalid')}</Alert>}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <TextField select size="small" label={t('showcase.texts.defaultLocale')} value={draft.defaultLocale}
                helperText={t('showcase.texts.defaultLocaleHint')} sx={{ minWidth: 220 }}
                onChange={(event) => change(() => ({ defaultLocale: event.target.value }))}>
                {supportedLangs.map((code) => <MenuItem key={code} value={code}>{languageMeta[code].nativeName}</MenuItem>)}
              </TextField>
              <Box sx={{ flex: 1 }} />
              <Button variant="outlined" startIcon={<EditNoteOutlined />} disabled={login} data-testid="showcase-edit-texts"
                onClick={() => setTextsOpen(true)}>{t('showcase.texts.edit')}</Button>
            </Stack>
          </Paper>
          <Divider sx={{ display: { lg: 'none' } }} />
        </Stack>
      </Grid>

      <Grid size={{ xs: 12, lg: 7 }}>
        <ShowcasePreviewPane patch={patch} locale={locale} onLocaleChange={setLocale} blocked={invalid.length > 0} dirty={dirty} />
      </Grid>
    </Grid>

    <ShowcaseTextsDrawer open={textsOpen} onClose={() => setTextsOpen(false)} locale={locale}
      onLocaleChange={setLocale} copy={draft.copy} onChange={setText} />
    <Snackbar open={Boolean(notice)} autoHideDuration={5000} onClose={() => setNotice('')} message={notice} />
  </Box>;
}
