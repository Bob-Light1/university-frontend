/**
 * @file ValueTile.jsx
 * @description One measured figure: value, change against the previous period
 * (arrow + words, neutral ink — a rise in reminders is neither good nor bad),
 * what it counts, and its state on the offer.
 */
import { Paper, Stack, Typography, Chip } from '@mui/material';
import { TrendingUp, TrendingDown, TrendingFlat } from '@mui/icons-material';
import { useAppTranslation } from '../../hooks/useAppTranslation';
import { FEATURE_STATES } from '../../config/featureConstants';
import { describeChange, formatCount } from './valueFormat';

const CHANGE_ICON = { up: TrendingUp, down: TrendingDown, same: TrendingFlat };

export default function ValueTile({ metric, periodLabel, size = 'regular' }) {
  const { t, i18n } = useAppTranslation('value');
  const change = describeChange(metric, i18n.language);
  const Icon = CHANGE_ICON[change.kind];
  const changeText = {
    up: t('change', { change: change.change, period: periodLabel }),
    down: t('change', { change: change.change, period: periodLabel }),
    same: t('same', { period: periodLabel }),
    new: t('previousZero'),
    none: null,
  }[change.kind];

  return <Paper variant="outlined" data-testid={`value-metric-${metric.key}`}
    sx={{ p: size === 'large' ? 2.5 : 2, height: '100%', display: 'flex', flexDirection: 'column', gap: 0.5, borderRadius: 2 }}>
    <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between">
      <Typography variant="body2" fontWeight={650} color="text.secondary">{t(`metrics.${metric.key}.label`)}</Typography>
      {metric.state === FEATURE_STATES.READ_ONLY && <Chip size="small" variant="outlined" label={t('readOnly')} sx={{ height: 20, fontSize: '0.65rem' }} />}
    </Stack>
    <Typography component="p" fontWeight={750} data-testid="value-figure"
      sx={{ fontSize: size === 'large' ? 40 : 30, lineHeight: 1.15, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
      {formatCount(metric.value, i18n.language)}
    </Typography>
    {changeText && <Stack direction="row" spacing={0.5} alignItems="center" color="text.secondary">
      {Icon && <Icon sx={{ fontSize: 16 }} aria-hidden="true" />}
      <Typography variant="caption" fontWeight={600}>{changeText}</Typography>
    </Stack>}
    <Typography variant="caption" color="text.secondary" sx={{ mt: 'auto', pt: 0.5, lineHeight: 1.5 }}>
      {metric.value === 0 ? t('unused') : t(`metrics.${metric.key}.hint`)}
    </Typography>
  </Paper>;
}
