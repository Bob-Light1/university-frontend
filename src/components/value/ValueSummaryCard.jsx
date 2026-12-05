/**
 * @file ValueSummaryCard.jsx
 * @description Three measured figures of the last 30 days on the campus
 * dashboard, with a link to the full "Value delivered" page. Shows the first
 * figures the server reports that are not zero, in its order; nothing when the
 * report cannot be read (the dashboard never fails because of it).
 */
import { Link } from 'react-router-dom';
import { Paper, Stack, Typography, Button, Box } from '@mui/material';
import { InsightsOutlined, ArrowForward } from '@mui/icons-material';
import { useAppTranslation } from '../../hooks/useAppTranslation';
import { DEFAULT_VALUE_PERIOD } from '../../config/valueConstants';
import useCampusValue from './useCampusValue';
import ValueTile from './ValueTile';

const SHOWN = 3;

export default function ValueSummaryCard({ campusId }) {
  const { t } = useAppTranslation('value');
  const { report } = useCampusValue(campusId, DEFAULT_VALUE_PERIOD);
  const metrics = (report?.metrics ?? []).filter((metric) => metric.value > 0).slice(0, SHOWN);
  if (!metrics.length) return null;

  return <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, mb: 3, borderRadius: 3 }} data-testid="value-summary-card">
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
      <InsightsOutlined color="primary" />
      <Box sx={{ flex: 1 }}>
        <Typography variant="subtitle1" fontWeight={800}>{t('summaryTitle')}</Typography>
        <Typography variant="body2" color="text.secondary">{t('summarySubtitle', { period: t(`periods.${DEFAULT_VALUE_PERIOD}`) })}</Typography>
      </Box>
      <Button component={Link} to={`/campus/${campusId}/value`} endIcon={<ArrowForward />} data-testid="value-summary-link">{t('seeAll')}</Button>
    </Stack>
    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: `repeat(${metrics.length}, minmax(0, 1fr))` } }}>
      {metrics.map((metric) => <ValueTile key={metric.key} metric={metric} periodLabel={t(`periods.${DEFAULT_VALUE_PERIOD}`)} />)}
    </Box>
  </Paper>;
}
