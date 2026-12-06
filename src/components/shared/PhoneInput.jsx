/**
 * @file PhoneInput.jsx
 * @description Saisie de téléphone avec sélecteur de code pays.
 * Pays par défaut : Cameroun (+237).
 * Produit une valeur E.164-like : "+237612345678" (sans espaces ni parenthèses).
 *
 * Intégration Formik :
 *   <PhoneInput
 *     name="phone"
 *     label="Téléphone"
 *     value={formik.values.phone}
 *     onChange={(v) => formik.setFieldValue('phone', v)}
 *     onBlur={formik.handleBlur}
 *     error={formik.touched.phone && Boolean(formik.errors.phone)}
 *     helperText={formik.touched.phone && formik.errors.phone}
 *     required
 *   />
 *
 * Le schéma Yup correspondant : yupPhone(true) depuis validationRules.js
 */

import { useState } from 'react';
import {
  FormControl, InputLabel, OutlinedInput, InputAdornment,
  Select, MenuItem, FormHelperText, Typography, Stack, Divider,
} from '@mui/material';

// ── Codes pays ─────────────────────────────────────────────────────────────────

const COUNTRY_CODES = [
  // ── Afrique centrale (défaut)
  { code: '+237', flag: '🇨🇲', name: 'Cameroun'          },
  { code: '+236', flag: '🇨🇫', name: 'Centrafrique'       },
  { code: '+235', flag: '🇹🇩', name: 'Tchad'             },
  { code: '+242', flag: '🇨🇬', name: 'Congo'             },
  { code: '+241', flag: '🇬🇦', name: 'Gabon'             },
  { code: '+240', flag: '🇬🇶', name: 'Guinée Éq.'        },
  // ── Afrique de l'Ouest
  { code: '+225', flag: '🇨🇮', name: "Côte d'Ivoire"      },
  { code: '+221', flag: '🇸🇳', name: 'Sénégal'           },
  { code: '+223', flag: '🇲🇱', name: 'Mali'              },
  { code: '+226', flag: '🇧🇫', name: 'Burkina Faso'       },
  { code: '+227', flag: '🇳🇪', name: 'Niger'             },
  { code: '+228', flag: '🇹🇬', name: 'Togo'              },
  { code: '+229', flag: '🇧🇯', name: 'Bénin'             },
  { code: '+224', flag: '🇬🇳', name: 'Guinée'            },
  { code: '+234', flag: '🇳🇬', name: 'Nigéria'           },
  { code: '+233', flag: '🇬🇭', name: 'Ghana'             },
  // ── Afrique de l'Est
  { code: '+254', flag: '🇰🇪', name: 'Kenya'             },
  { code: '+255', flag: '🇹🇿', name: 'Tanzanie'          },
  { code: '+256', flag: '🇺🇬', name: 'Ouganda'           },
  { code: '+250', flag: '🇷🇼', name: 'Rwanda'            },
  { code: '+243', flag: '🇨🇩', name: 'R.D. Congo'         },
  // ── Afrique du Nord
  { code: '+212', flag: '🇲🇦', name: 'Maroc'             },
  { code: '+213', flag: '🇩🇿', name: 'Algérie'           },
  { code: '+216', flag: '🇹🇳', name: 'Tunisie'           },
  // ── Europe
  { code: '+33',  flag: '🇫🇷', name: 'France'            },
  { code: '+32',  flag: '🇧🇪', name: 'Belgique'          },
  { code: '+41',  flag: '🇨🇭', name: 'Suisse'            },
  { code: '+44',  flag: '🇬🇧', name: 'Royaume-Uni'        },
  { code: '+49',  flag: '🇩🇪', name: 'Allemagne'         },
  // ── Amérique
  { code: '+1',   flag: '🇺🇸', name: 'USA / Canada'       },
  { code: '+55',  flag: '🇧🇷', name: 'Brésil'            },
];

// Trier du plus long au plus court pour éviter les préfixes ambigus (+237 avant +2)
const SORTED_CODES = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);

const DEFAULT_CODE = '+237';

// ── Parsing ────────────────────────────────────────────────────────────────────

const parsePhone = (fullValue) => {
  if (!fullValue) return { code: DEFAULT_CODE, local: '' };

  const norm = fullValue.replace(/[\s()-]/g, '');

  for (const cc of SORTED_CODES) {
    if (norm.startsWith(cc.code)) {
      return { code: cc.code, local: norm.slice(cc.code.length) };
    }
  }

  return { code: DEFAULT_CODE, local: norm.replace(/^\+?/, '') };
};

// ── Composant ──────────────────────────────────────────────────────────────────

/**
 * @param {string}   name        - Nom du champ Formik
 * @param {string}   label       - Label affiché (flottant, style TextField MUI)
 * @param {string}   value       - Valeur complète : "+237612345678"
 * @param {function} onChange    - Appelée avec la nouvelle valeur complète (string)
 * @param {function} onBlur      - Handler Formik (handleBlur)
 * @param {boolean}  error       - Etat d'erreur
 * @param {string}   helperText  - Message d'erreur ou d'aide
 * @param {boolean}  required
 * @param {boolean}  disabled
 * @param {'small'|'medium'} size
 */
export default function PhoneInput({
  name,
  label,
  value = '',
  onChange,
  onBlur,
  error = false,
  helperText,
  required = false,
  disabled = false,
  size = 'medium',
}) {
  const [countryCode, setCountryCode] = useState(() => parsePhone(value).code);
  const [localNumber, setLocalNumber] = useState(() => parsePhone(value).local);

  // Re-split when the parent supplies a different value (form reset, record
  // loaded). Adjusted during render, as React recommends for state derived
  // from a prop, rather than in an effect that renders twice.
  const [parsedValue, setParsedValue] = useState(value);
  if (value !== parsedValue) {
    const { code, local } = parsePhone(value);
    setParsedValue(value);
    setCountryCode(code);
    setLocalNumber(local);
  }

  const handleCodeChange = (newCode) => {
    setCountryCode(newCode);
    onChange?.(`${newCode}${localNumber}`);
  };

  const handleLocalChange = (raw) => {
    const digits = raw.replace(/\D/g, '');
    setLocalNumber(digits);
    onChange?.(`${countryCode}${digits}`);
  };

  const selectedEntry = COUNTRY_CODES.find((c) => c.code === countryCode);
  // Le label passé à OutlinedInput définit la largeur du notch — doit inclure " *" si required
  const notchLabel = required ? `${label} *` : label;

  return (
    <FormControl error={error} fullWidth variant="outlined" size={size}>
      <InputLabel htmlFor={`${name}-local`} shrink required={required}>
        {label}
      </InputLabel>

      <OutlinedInput
        id={`${name}-local`}
        name={name}
        value={localNumber}
        onChange={(e) => handleLocalChange(e.target.value)}
        onBlur={onBlur}
        label={notchLabel}
        notched
        placeholder="612 345 678"
        disabled={disabled}
        inputProps={{ inputMode: 'numeric', 'aria-label': 'Phone number' }}
        sx={{ borderRadius: 2 }}
        startAdornment={
          <InputAdornment position="start" sx={{ mr: 0 }}>
            {/* Sélecteur de code pays — variant standard pour ne pas doubler le border */}
            <Select
              value={countryCode}
              onChange={(e) => handleCodeChange(e.target.value)}
              disabled={disabled}
              variant="standard"
              disableUnderline
              aria-label="Country code"
              renderValue={() =>
                selectedEntry ? `${selectedEntry.flag} ${selectedEntry.code}` : countryCode
              }
              sx={{
                minWidth: 88,
                fontSize: size === 'small' ? '0.875rem' : '1rem',
                '& .MuiSelect-select': {
                  py: 0,
                  pr: '24px !important',
                  pl: 0,
                },
                '& .MuiSvgIcon-root': { right: 0 },
              }}
              MenuProps={{ PaperProps: { sx: { maxHeight: 320 } } }}
            >
              {COUNTRY_CODES.map((cc) => (
                <MenuItem value={cc.code} key={`${cc.code}-${cc.name}`}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <span>{cc.flag}</span>
                    <Typography variant="body2" sx={{ minWidth: 36, fontVariantNumeric: 'tabular-nums' }}>
                      {cc.code}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {cc.name}
                    </Typography>
                  </Stack>
                </MenuItem>
              ))}
            </Select>

            <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 0.5 }} />
          </InputAdornment>
        }
      />

      {helperText && (
        <FormHelperText sx={{ mx: 0 }}>{helperText}</FormHelperText>
      )}
    </FormControl>
  );
}
