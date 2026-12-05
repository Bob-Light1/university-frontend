/**
 * @file valueFormat.js
 * @description Locale-aware formatting of the value report, and the honest
 * reading of a change: no percentage against a zero, none at all when the
 * campus did not exist for the whole previous period.
 */

/** Grouped integer in the reader's language. */
export const formatCount = (value, language) => new Intl.NumberFormat(language).format(value);

/**
 * The period a report covers. `to` is exclusive (the window is [from, to)),
 * so the last day shown is the instant before it. Dates are UTC, like the windows.
 */
export function formatWindow({ from, to }, language) {
  const format = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' });
  return { from: format.format(new Date(from)), to: format.format(new Date(new Date(to).getTime() - 1)) };
}

/**
 * How this period compares with the previous one.
 * @returns {{ kind: 'none'|'same'|'new'|'up'|'down', change?: string }}
 */
export function describeChange(metric, language) {
  if (!metric.comparable) return { kind: 'none' };
  const { value, previous } = metric;
  if (previous === 0) return value === 0 ? { kind: 'same' } : { kind: 'new' };
  const ratio = (value - previous) / previous;
  if (Math.abs(ratio) < 0.005) return { kind: 'same' };
  const change = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0, signDisplay: 'always' }).format(ratio);
  return { kind: ratio > 0 ? 'up' : 'down', change };
}

/** Metrics grouped by the module that measured them, in the server's order. */
export function groupByModule(metrics) {
  const groups = new Map();
  for (const metric of metrics) {
    if (!groups.has(metric.module)) groups.set(metric.module, []);
    groups.get(metric.module).push(metric);
  }
  return [...groups].map(([module, items]) => ({ module, items }));
}
