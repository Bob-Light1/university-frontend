/**
 * @file ValueDeliveredPage.jsx
 * @description "Value delivered" — what the platform did for a campus over a
 * period, measured from its own records and compared with the period before.
 * Backend contract and rules: docs/architecture/INSTITUTION_SHOWCASE.md (S3).
 *
 * Nothing on this page is estimated. A figure exists because a row exists; a
 * module the campus does not have is absent (hidden on the offer), one it has
 * in read-only keeps its history with a badge. A zero is said plainly
 * ("available — not used in this period"), never hidden: it is the honest
 * prompt to use what is already paid for.
 *
 * Two entries:
 *   /campus/:campusId/value — the campus manager (and a global role browsing it);
 *   /director/value         — a global role, with a campus picker (?campus=).
 */
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Box, Stack, Typography, ToggleButtonGroup, ToggleButton, Alert, Button, Skeleton,
} from '@mui/material';
import { useAppTranslation } from '../../hooks/useAppTranslation';
import { VALUE_PERIODS, DEFAULT_VALUE_PERIOD } from '../../config/valueConstants';
import useCampusValue from './useCampusValue';
import { formatWindow, groupByModule } from './valueFormat';
import ValueTile from './ValueTile';
import CampusPicker from './CampusPicker';

function ReportBody({ report, period }) {
  const { t, i18n } = useAppTranslation('value');
  const periodLabel = t(`periods.${period}`);
  const span = formatWindow(report.window, i18n.language);
  const groups = groupByModule(report.metrics);

  return <>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} data-testid="value-window">
      {t('window', span)}
    </Typography>
    {report.incomplete && <Alert severity="warning" sx={{ mb: 2 }}>{t('incomplete')}</Alert>}
    {!report.comparable && <Alert severity="info" sx={{ mb: 2 }}>{t('notComparable')}</Alert>}
    {groups.length === 0 && <Alert severity="info">{t('empty')}</Alert>}
    <Stack spacing={3}>
      {groups.map(({ module, items }) => <Box key={module} component="section" aria-labelledby={`value-${module}`}>
        <Typography id={`value-${module}`} variant="overline" color="text.secondary" fontWeight={700} sx={{ letterSpacing: '0.1em' }}>
          {t(`modules.${module}`)}
        </Typography>
        <Box sx={{ display: 'grid', gap: 1.5, mt: 0.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' } }}>
          {items.map((metric) => <ValueTile key={metric.key} metric={metric} periodLabel={periodLabel} />)}
        </Box>
      </Box>)}
    </Stack>
    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>{t('method')}</Typography>
  </>;
}

/**
 * @param {object} props
 * @param {boolean} [props.pick] — choose the campus with a picker (global roles)
 */
export default function ValueDeliveredPage({ pick = false }) {
  const { t } = useAppTranslation('value');
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [picked, setPicked] = useState(null);
  const [period, setPeriod] = useState(DEFAULT_VALUE_PERIOD);

  const campusId = pick ? (picked?.id ?? searchParams.get('campus')) : params.campusId;
  const { report, loading, error, retry } = useCampusValue(campusId, period);

  const choose = (campus) => {
    setPicked(campus);
    setSearchParams({ campus: campus.id }, { replace: true });
  };

  return <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1200, mx: 'auto' }} data-testid="value-page">
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'flex-end' }} sx={{ mb: 1 }}>
      <Box sx={{ flex: 1 }}>
        <Typography variant="h5" fontWeight={800}>{t('title')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {report ? t('subtitle', { campus: report.campus.name }) : t('subtitleNoCampus')}
        </Typography>
      </Box>
      {pick && <CampusPicker value={picked ?? (report ? { id: report.campus.id, name: report.campus.name } : null)} onChange={choose} />}
      <ToggleButtonGroup size="small" exclusive value={period} onChange={(_event, value) => value && setPeriod(value)} aria-label={t('periodLabel')}>
        {VALUE_PERIODS.map((value) => <ToggleButton key={value} value={value} data-testid={`value-period-${value}`}>{t(`periods.${value}`)}</ToggleButton>)}
      </ToggleButtonGroup>
    </Stack>

    {error && <Alert severity="error" sx={{ mt: 2 }} action={error === 403 ? null : <Button color="inherit" onClick={retry}>{t('retry')}</Button>}>
      {error === 403 ? t('forbidden') : t('error')}
    </Alert>}
    {loading && <Box sx={{ display: 'grid', gap: 1.5, mt: 3, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' } }}>
      {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} variant="rounded" height={132} />)}
    </Box>}
    {report && !loading && <ReportBody report={report} period={period} />}
  </Box>;
}
