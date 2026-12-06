/**
 * @file valueConstants.js
 * @description Frontend mirror of the value report contract
 * (`backend/shared/constants/value-metrics.constants.js` — the backend is the
 * single source of truth). Only the periods are mirrored: the metrics are
 * rendered from the keys the server returns, never from a list kept here.
 */

/** Rolling periods the report accepts, in display order. */
export const VALUE_PERIODS = Object.freeze(['30d', '90d', '365d']);

export const DEFAULT_VALUE_PERIOD = '30d';
