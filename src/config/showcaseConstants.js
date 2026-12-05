/**
 * @file showcaseConstants.js
 * @description Frontend mirror of the institution showcase contract
 * (`backend/modules/campus/showcase.constants.js` — the backend is the single
 * source of truth, CLAUDE.md §0.1). Only vocabularies and limits the forms and
 * the public page must know are mirrored here.
 */

/** Presentation modes of the public home page. */
export const SHOWCASE_MODE = Object.freeze({
  FULL: 'full',                // institution showcase, "Powered by" and sales link
  INSTITUTION: 'institution',  // institution showcase, no platform promotion
  LOGIN: 'login',              // sign-in only
});

/** Sections an ADMIN can switch on or off, in page order. */
export const SHOWCASE_SECTIONS = Object.freeze(['figures', 'benefits', 'roles', 'campuses', 'trust', 'faq', 'closing']);

/** Custom texts an ADMIN can write per locale, with their maximum length. */
export const SHOWCASE_COPY_LIMITS = Object.freeze({ heroTitle: 120, heroBody: 400, closingTitle: 120, closingBody: 300 });

/** Institution-wide figures that can be published. */
export const SHOWCASE_FIGURES = Object.freeze(['students', 'teachers', 'campuses']);

/** Portal action attached to a campus entry. */
export const PORTAL_ACTION = Object.freeze({ ENROLL: 'enroll', VISIT: 'visit' });

/** Stable error code of a stale save (409). */
export const SHOWCASE_REVISION_CONFLICT = 'SHOWCASE_REVISION_CONFLICT';

/**
 * Live preview protocol between the ADMIN configuration screen and the framed
 * preview page. Messages are accepted from the same origin and the parent frame
 * only; the payload is the one the server builds (POST /admin/showcase/preview).
 */
export const SHOWCASE_PREVIEW = Object.freeze({
  PATH: '/showcase-preview',
  READY: 'showcase-preview:ready',      // frame → parent: ready to receive
  PAYLOAD: 'showcase-preview:payload',  // parent → frame: { data }
});
