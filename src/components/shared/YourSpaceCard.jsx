/**
 * @file YourSpaceCard.jsx
 * @description "Your space" — a short, collapsible tour of what this user can
 * do here, at the top of every role dashboard.
 *
 * The entries are the ones the navigation drawer shows (NavItemsContext):
 * same entitlement filter, same permissions, same links. An entry appears here
 * when it declares a `space` key; its text lives in the `space` namespace,
 * with a wording of its own for families, students and teachers where the
 * generic one would read as written for staff.
 *
 * Never insistent: one click folds it away, and the choice is remembered per
 * role on this device.
 */
import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Paper, Box, Stack, Typography, IconButton, Collapse, Chip, Tooltip,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ExpandMore, SpaceDashboardOutlined } from '@mui/icons-material';
import { AuthContext } from '../../context/AuthContext';
import { useVisibleNavItems } from '../../context/NavItemsContext';
import { useAppTranslation } from '../../hooks/useAppTranslation';

const STORAGE_PREFIX = 'erp_space_card:';

const readFolded = (key) => {
  try { return localStorage.getItem(key) === 'folded'; } catch { return false; }
};

const storeFolded = (key, folded) => {
  try { localStorage.setItem(key, folded ? 'folded' : 'open'); } catch { /* storage unavailable */ }
};

/** One entry: icon, name and what it does for this user. */
function SpaceEntry({ item, role, t }) {
  const Icon = item.icon;
  const body = t([`items.${item.space}.${role}`, `items.${item.space}.body`]);
  const content = <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ p: 1.5, height: '100%' }}>
    {Icon && <Box sx={(theme) => ({
      display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 1.5, flexShrink: 0,
      bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.2 : 0.08), color: 'primary.main',
    })}><Icon fontSize="small" /></Box>}
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography variant="body2" fontWeight={700}>{t(`items.${item.space}.title`)}</Typography>
        {item.badge && <Chip size="small" variant="outlined" label={item.badge} sx={{ height: 18, fontSize: '0.62rem' }} />}
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25, lineHeight: 1.5 }}>{body}</Typography>
    </Box>
  </Stack>;

  const frame = {
    display: 'block', height: '100%', borderRadius: 2, border: 1, borderColor: 'divider',
    color: 'inherit', textDecoration: 'none', transition: 'border-color .15s, background-color .15s',
  };
  if (item.disabled) {
    return <Box sx={{ ...frame, opacity: 0.55 }} aria-disabled="true">{content}</Box>;
  }
  return <Box component={Link} to={item.link} data-testid={`space-entry-${item.space}`}
    sx={{ ...frame, '&:hover, &:focus-visible': { borderColor: 'primary.main', bgcolor: 'action.hover' } }}>
    {content}
  </Box>;
}

export default function YourSpaceCard() {
  const { t } = useAppTranslation('space');
  const role = String(useContext(AuthContext)?.user?.role ?? '').toLowerCase();
  const items = useVisibleNavItems().filter((item) => item.space);
  const storageKey = `${STORAGE_PREFIX}${role}`;
  const [folded, setFolded] = useState(() => readFolded(storageKey));

  if (!items.length) return null;

  const toggle = () => {
    storeFolded(storageKey, !folded);
    setFolded(!folded);
  };

  return <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, mb: 3, borderRadius: 3 }} data-testid="your-space-card">
    <Stack direction="row" spacing={1.5} alignItems="center">
      <SpaceDashboardOutlined color="primary" />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle1" fontWeight={800}>{t('title')}</Typography>
        {!folded && <Typography variant="body2" color="text.secondary">{t('subtitle', { count: items.length })}</Typography>}
      </Box>
      <Tooltip title={folded ? t('show') : t('hide')}>
        <IconButton onClick={toggle} aria-expanded={!folded} aria-label={folded ? t('show') : t('hide')} data-testid="your-space-toggle">
          <ExpandMore sx={{ transform: folded ? 'none' : 'rotate(180deg)', transition: 'transform .2s' }} />
        </IconButton>
      </Tooltip>
    </Stack>
    <Collapse in={!folded} unmountOnExit>
      <Box sx={{
        display: 'grid', gap: 1.25, mt: 2,
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
      }}>
        {items.map((item) => <SpaceEntry key={item.link} item={item} role={role} t={t} />)}
      </Box>
    </Collapse>
  </Paper>;
}
