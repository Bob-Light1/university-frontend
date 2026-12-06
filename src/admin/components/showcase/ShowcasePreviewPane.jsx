/**
 * @file ShowcasePreviewPane.jsx
 * @description Live preview of the public home page for the draft being edited.
 *
 * The draft is sent to POST /admin/showcase/preview (debounced): the server
 * builds the payload with the same code as the real page, nothing is stored.
 * The payload is handed to a same-origin frame (/showcase-preview) by
 * postMessage. The frame renders at a real device width and is scaled down to
 * fit, so the desktop and mobile layouts are the ones visitors get.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Paper, Stack, Typography, TextField, MenuItem, ToggleButtonGroup, ToggleButton, Chip, Alert, Box,
} from '@mui/material';
import { DesktopWindowsOutlined, PhoneIphoneOutlined } from '@mui/icons-material';
import { previewShowcase } from '../../../services/showcaseService';
import { SHOWCASE_PREVIEW } from '../../../config/showcaseConstants';
import { useAppTranslation } from '../../../hooks/useAppTranslation';
import { useLanguage } from '../../../hooks/useLanguage';

const DEVICE_WIDTH = Object.freeze({ desktop: 1280, mobile: 390 });
/**
 * Frame height. Beside the settings (lg+) the pane is pinned below the app bar,
 * so it must fit the window — a laptop screen included — or it slides away as
 * soon as the settings scroll. 200px = pin offset + pane header and padding.
 */
const FRAME_HEIGHT = { xs: 560, lg: 'clamp(360px, calc(100dvh - 200px), 680px)' };
const DEBOUNCE_MS = 350;

/**
 * @param {object} props
 * @param {object} props.patch — PATCH body of the draft (see showcaseDraft.toPatch)
 * @param {string} props.locale — previewed language
 * @param {(locale: string) => void} props.onLocaleChange
 * @param {boolean} props.blocked — the draft is invalid: keep the last preview
 * @param {boolean} props.dirty — the draft differs from what is saved
 */
export default function ShowcasePreviewPane({ patch, locale, onLocaleChange, blocked, dirty }) {
  const { t } = useAppTranslation('admin');
  const { supportedLangs, languageMeta } = useLanguage();
  const frame = useRef(null);
  const box = useRef(null);
  const ready = useRef(false);
  const latest = useRef(null);
  const [device, setDevice] = useState('desktop');
  const [boxSize, setBoxSize] = useState({ width: 0, height: 0 });
  const [payload, setPayload] = useState(null);
  const [failed, setFailed] = useState(false);
  const patchKey = JSON.stringify(patch);

  useEffect(() => {
    const element = box.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setBoxSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Build the preview on the server, debounced; a stale answer is dropped.
  useEffect(() => {
    if (blocked) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      previewShowcase(JSON.parse(patchKey), locale).then(
        (data) => { if (!cancelled) { setPayload(data); setFailed(false); } },
        () => { if (!cancelled) setFailed(true); },
      );
    }, DEBOUNCE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [patchKey, locale, blocked]);

  const send = useCallback((data) => {
    frame.current?.contentWindow?.postMessage({ type: SHOWCASE_PREVIEW.PAYLOAD, data }, window.location.origin);
  }, []);

  useEffect(() => {
    latest.current = payload;
    if (payload && ready.current) send(payload);
  }, [payload, send]);

  // The frame announces itself once mounted (also after a reload of the frame).
  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type !== SHOWCASE_PREVIEW.READY) return;
      ready.current = true;
      if (latest.current) send(latest.current);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [send]);

  const width = DEVICE_WIDTH[device];
  const scale = boxSize.width ? Math.min(1, boxSize.width / width) : 1;
  const offset = Math.max(0, (boxSize.width - width * scale) / 2);

  return <Paper variant="outlined" sx={{ p: 2, position: { lg: 'sticky' }, top: { lg: 88 } }}>
    <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ flex: 1 }}>{t('showcase.preview.title')}</Typography>
      {dirty && <Chip size="small" color="warning" variant="outlined" label={t('showcase.preview.draft')} />}
      <TextField select size="small" data-testid="showcase-preview-locale" label={t('showcase.preview.locale')} value={locale}
        onChange={(event) => onLocaleChange(event.target.value)} sx={{ minWidth: 150 }}>
        {supportedLangs.map((code) => <MenuItem key={code} value={code}>{languageMeta[code].nativeName}</MenuItem>)}
      </TextField>
      <ToggleButtonGroup size="small" exclusive value={device} onChange={(_event, value) => value && setDevice(value)}>
        <ToggleButton value="desktop" aria-label={t('showcase.preview.desktop')}><DesktopWindowsOutlined fontSize="small" /></ToggleButton>
        <ToggleButton value="mobile" data-testid="showcase-device-mobile" aria-label={t('showcase.preview.mobile')}><PhoneIphoneOutlined fontSize="small" /></ToggleButton>
      </ToggleButtonGroup>
    </Stack>
    {blocked && <Alert severity="warning" sx={{ mb: 1.5 }}>{t('showcase.preview.fixErrors')}</Alert>}
    {failed && <Alert severity="error" sx={{ mb: 1.5 }}>{t('showcase.preview.unavailable')}</Alert>}
    <Box ref={box} sx={{ position: 'relative', height: FRAME_HEIGHT, overflow: 'hidden', borderRadius: 1, border: 1, borderColor: 'divider', bgcolor: 'action.hover' }}>
      <iframe
        ref={frame}
        data-testid="showcase-preview-frame"
        title={t('showcase.preview.frameTitle')}
        src={SHOWCASE_PREVIEW.PATH}
        // Same origin is required to receive the payload; the sandbox still
        // forbids top navigation, popups and form submission from the preview.
        sandbox="allow-scripts allow-same-origin"
        style={{
          position: 'absolute', top: 0, left: offset, border: 0, background: '#fff',
          width, height: boxSize.height / scale, transform: `scale(${scale})`, transformOrigin: 'top left',
        }}
      />
    </Box>
  </Paper>;
}
