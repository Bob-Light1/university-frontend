/**
 * @file I18nLoader.jsx
 * @description Full-page spinner shown while the first translation namespaces load.
 */
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';

export default function I18nLoader() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <CircularProgress />
    </Box>
  );
}
