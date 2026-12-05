/**
 * @file showcaseDraft.js
 * @description Pure helpers of the showcase configuration screen: the editable
 * draft, whether it differs from what is saved, and the PATCH body that turns
 * one into the other. The same body feeds the live preview, so what is
 * previewed is exactly what would be saved.
 */
import { SHOWCASE_COPY_LIMITS, SHOWCASE_FIGURES } from '../../../config/showcaseConstants';

const COPY_KEYS = Object.freeze(Object.keys(SHOWCASE_COPY_LIMITS));

/** Editable copy of a configuration returned by GET/PATCH /admin/showcase. */
export function draftFrom(config) {
  return {
    mode: config.mode,
    sections: { ...config.sections },
    figureKeys: [...config.figureKeys],
    defaultLocale: config.defaultLocale,
    copy: Object.fromEntries(Object.entries(config.copy ?? {}).map(([locale, texts]) => [locale, { ...texts }])),
  };
}

/** A text as the server will store it: trimmed, empty meaning "standard text". */
const stored = (copy, locale, key) => String(copy?.[locale]?.[key] ?? '').trim();

/** Texts that differ between two copies, as `{ locale: { key: text | null } }`. */
function copyChanges(before, after) {
  const changes = {};
  const locales = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  for (const locale of locales) {
    for (const key of COPY_KEYS) {
      const previous = stored(before, locale, key);
      const next = stored(after, locale, key);
      if (previous !== next) (changes[locale] ??= {})[key] = next || null;
    }
  }
  return changes;
}

/**
 * PATCH body for the draft, quoting the revision it was based on. Settings are
 * sent whole; texts only where they changed (null clears one).
 */
export function toPatch(saved, draft) {
  const copy = copyChanges(saved.copy, draft.copy);
  return {
    revision: saved.revision,
    mode: draft.mode,
    sections: draft.sections,
    figureKeys: SHOWCASE_FIGURES.filter((key) => draft.figureKeys.includes(key)),
    defaultLocale: draft.defaultLocale,
    ...(Object.keys(copy).length ? { copy } : {}),
  };
}

/** Whether saving the draft would change anything. */
export function isDirty(saved, draft) {
  if (!saved || !draft) return false;
  const patch = toPatch(saved, draft);
  return Boolean(patch.copy)
    || patch.mode !== saved.mode
    || patch.defaultLocale !== saved.defaultLocale
    || patch.figureKeys.join() !== SHOWCASE_FIGURES.filter((key) => saved.figureKeys.includes(key)).join()
    || Object.keys(draft.sections).some((section) => draft.sections[section] !== saved.sections[section]);
}

/** Texts over their limit, as `[{ locale, key, max }]` — the server would refuse them. */
export function tooLongTexts(draft) {
  return Object.entries(draft.copy).flatMap(([locale, texts]) => COPY_KEYS
    .filter((key) => stored({ [locale]: texts }, locale, key).length > SHOWCASE_COPY_LIMITS[key])
    .map((key) => ({ locale, key, max: SHOWCASE_COPY_LIMITS[key] })));
}

/** Number of custom texts per locale, for the summary. */
export function textCounts(draft) {
  return Object.entries(draft.copy)
    .map(([locale, texts]) => [locale, COPY_KEYS.filter((key) => stored({ [locale]: texts }, locale, key)).length])
    .filter(([, count]) => count > 0);
}

export { COPY_KEYS };
