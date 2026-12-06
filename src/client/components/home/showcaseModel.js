/**
 * @file showcaseModel.js
 * @description Pure derivations from the public showcase payload, shared by the
 * home sections, the navbar and the footer so they never disagree about which
 * sections exist or where "Enroll" leads.
 */
import { RTL_LANGUAGES } from '../../../i18n/i18n';
import { BRAND } from '../../../config/brand';
import { SHOWCASE_MODE } from '../../../config/showcaseConstants';

/** In-page anchors of the sections that have one, in page order. */
const SECTION_ANCHORS = Object.freeze([
  { section: 'benefits', id: 'benefits', label: 'nav.benefits' },
  { section: 'roles', id: 'spaces', label: 'nav.spaces' },
  { section: 'campuses', id: 'campuses', label: 'nav.campuses' },
  { section: 'faq', id: 'faq', label: 'nav.faq' },
]);

/** Whether the campus list is actually rendered (switched on AND not empty). */
export const showsCampuses = (data) => Boolean(data?.sections?.campuses && data.campuses?.length);

/**
 * Anchors of the sections rendered for this payload; empty in sign-in mode.
 * @returns {Array<{ id: string, label: string }>}
 */
export function activeAnchors(data) {
  if (!data || data.mode === SHOWCASE_MODE.LOGIN) return [];
  return SECTION_ANCHORS
    .filter(({ section }) => (section === 'campuses' ? showsCampuses(data) : data.sections?.[section]))
    .map(({ id, label }) => ({ id, label }));
}

/**
 * Where the primary "Enroll" action leads: the campus page itself when only
 * one campus takes applications, the campus list when it is shown, otherwise
 * the list of links to choose from.
 * @returns {{ href: string, external: boolean } | { choices: Array<{ name: string, url: string }> } | null}
 */
export function enrollmentTarget(data) {
  const choices = data?.enrollment ?? [];
  if (!choices.length) return null;
  if (choices.length === 1) return { href: choices[0].url, external: true };
  if (showsCampuses(data)) return { href: '#campuses', external: false };
  return { choices };
}

/**
 * A custom text set by the ADMIN, with the language it is written in. The
 * server falls back to the default locale, so a text may be in another language
 * than the page: `lang` and `dir` follow the text, not the page.
 * @returns {{ text: string, lang: string, dir: 'ltr'|'rtl' } | null}
 */
export function customText(data, key) {
  const entry = data?.copy?.[key];
  if (!entry?.text) return null;
  return { text: entry.text, lang: entry.locale, dir: RTL_LANGUAGES.includes(entry.locale) ? 'rtl' : 'ltr' };
}

/**
 * The identity the public shell shows. The institution's name whenever one is
 * known; the product name and mark only in FULL mode. Before the showcase
 * answers (mode null) this fails closed, like the page itself: a client who
 * removed the platform promotion never sees it flash in.
 * @returns {{ name: string, product: boolean }}
 */
export function publicIdentity(data, mode) {
  const full = mode === SHOWCASE_MODE.FULL;
  const institution = data?.institutionName || BRAND.institution;
  if (institution) return { name: institution, product: full };
  return full ? { name: BRAND.name, product: true } : { name: '', product: false };
}
