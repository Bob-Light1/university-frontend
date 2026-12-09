import * as Yup from 'yup';
import i18n from '../i18n/i18n';
import { yupPassword, yupConfirmPassword } from '../utils/validationRules';

/**
 * @file activateSchema.js
 * @description Validation for the account-activation flow. The password policy
 * mirrors the backend (shared/utils/validation-helpers.validatePasswordStrength).
 */

/** Lazy, so the message follows the language at validation time (the `errors` namespace loads eagerly). */
const required = () => i18n.t('errors:validation.required');

/** Link mode: the token comes from the URL, the user only sets a password. */
export const activateLinkSchema = Yup.object({
  password:        yupPassword(),
  confirmPassword: yupConfirmPassword('password'),
});

/** Offline mode: the user supplies their identifier + the short code. */
export const activateCodeSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .required(required),
  code: Yup.string()
    .trim()
    .required(required),
  password:        yupPassword(),
  confirmPassword: yupConfirmPassword('password'),
});
