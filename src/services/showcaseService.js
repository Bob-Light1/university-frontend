/**
 * @file showcaseService.js
 * @description Institution showcase: the anonymous public read and the
 * ADMIN-only configuration routes.
 */
import api from '../api/axiosInstance';
import { API_BASE_URL } from '../config/env';

/**
 * Public showcase payload for a locale. Sent WITHOUT credentials on purpose:
 * the response is the same for everybody and is cached publicly by the server,
 * so an Authorization header would only defeat shared caches.
 *
 * @param {string} locale
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<object>} the `data` field of the response
 */
export async function fetchPublicShowcase(locale, { signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/campus/showcase?locale=${encodeURIComponent(locale)}`, {
    signal, credentials: 'omit', headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Showcase request failed (${response.status})`);
  const body = await response.json();
  return body.data;
}

/** ADMIN: the configuration in force, with its revision. */
export const getShowcaseConfig = () => api.get('/admin/showcase').then((response) => response.data.data);

/**
 * ADMIN: save a partial change. `revision` must be the one last read; a 409
 * carrying SHOWCASE_REVISION_CONFLICT means somebody saved in between.
 * @param {object} patch
 */
export const updateShowcaseConfig = (patch) => api.patch('/admin/showcase', patch).then((response) => response.data.data);

/**
 * ADMIN: the public payload the home page would serve with this draft applied
 * (same body as an update). Nothing is stored; the revision is not compared.
 * @param {object} patch
 * @param {string} locale
 */
export const previewShowcase = (patch, locale) => api.post('/admin/showcase/preview', patch, { params: { locale } })
  .then((response) => response.data.data);
