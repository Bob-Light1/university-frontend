/**
 * @file CampusPicker.jsx
 * @description Searchable campus selector for global roles. Searches on the
 * server (the list endpoint caps a page at 100), so an estate of any size stays
 * selectable; the first campus is chosen when nothing is selected yet.
 */
import { useEffect, useEffectEvent, useState } from 'react';
import { Autocomplete, TextField, CircularProgress } from '@mui/material';
import { getAllCampuses } from '../../services/admin_service';
import { useAppTranslation } from '../../hooks/useAppTranslation';

const PAGE = 20;
const DEBOUNCE_MS = 300;

/**
 * @param {object} props
 * @param {{ id: string, name: string }|null} props.value
 * @param {(campus: { id: string, name: string }) => void} props.onChange
 */
export default function CampusPicker({ value, onChange }) {
  const { t } = useAppTranslation('value');
  const [search, setSearch] = useState('');
  const [result, setResult] = useState({ search: null, options: [] });

  const selectFirst = useEffectEvent((options) => { if (!value && options[0]) onChange(options[0]); });

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      getAllCampuses({ search, limit: PAGE }).then((response) => {
        if (cancelled) return;
        const options = (response.data?.data ?? []).map((campus) => ({ id: String(campus._id), name: campus.campus_name }));
        setResult({ search, options });
        selectFirst(options);
      }, () => { if (!cancelled) setResult({ search, options: [] }); });
    }, DEBOUNCE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search]);

  const loading = result.search !== search;
  return <Autocomplete
    data-testid="value-campus-picker"
    sx={{ minWidth: 260 }}
    size="small"
    value={value}
    options={result.options}
    filterOptions={(options) => options}
    getOptionLabel={(option) => option.name}
    isOptionEqualToValue={(option, selected) => option.id === selected.id}
    onChange={(_event, campus) => campus && onChange(campus)}
    onInputChange={(_event, text, reason) => { if (reason === 'input') setSearch(text); }}
    loading={loading}
    noOptionsText={t('noCampus')}
    renderInput={(params) => <TextField {...params} label={t('campus')}
      slotProps={{ input: { ...params.InputProps, endAdornment: <>{loading && <CircularProgress size={16} />}{params.InputProps.endAdornment}</> } }} />}
  />;
}
