/**
 * @file qa-showcase-stub.cjs
 * @description Answers the public showcase read (GET /api/campus/showcase) for
 * the browser QA scripts, so they run against Vite alone, without a backend.
 *
 * The payload is built from the backend's own showcase constants (sibling
 * checkout, like the Puppeteer dependency these scripts already borrow), in the
 * shape `buildPublicShowcase()` returns: a mode or section renamed on the server
 * changes what these scripts serve.
 */
/* global require, module */
const { SHOWCASE_MODE, SHOWCASE_DEFAULTS } = require('../../backend/modules/campus/showcase.constants');

/**
 * Public payload of a mode.
 * @param {string} [mode]
 * @param {{ institutionName?: string|null, productName?: string, enrollment?: object[] }} [options]
 */
function showcasePayload(mode = SHOWCASE_MODE.FULL, { institutionName = null, productName = 'Wewigo', enrollment = [] } = {}) {
  const base = { mode, locale: 'en', institutionName };
  if (mode === SHOWCASE_MODE.LOGIN) return base;
  return {
    ...base,
    productName: mode === SHOWCASE_MODE.FULL ? productName : null,
    sections: { ...SHOWCASE_DEFAULTS.sections },
    copy: {},
    campuses: [],
    enrollment,
    figures: null,
  };
}

const isShowcaseRead = (request) => new URL(request.url()).pathname.endsWith('/campus/showcase');

/** Respond to a showcase read; any other request is left to the caller. */
function respondShowcase(request, payload) {
  return request.respond({
    status: 200,
    headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
    contentType: 'application/json',
    body: JSON.stringify({ success: true, message: 'OK', data: payload }),
  });
}

/**
 * Turn interception on and answer the showcase read; everything else continues.
 * @returns {Promise<Function>} the installed handler, for `page.off('request', …)`
 */
async function installShowcaseStub(page, payload = showcasePayload()) {
  await page.setRequestInterception(true);
  const handler = (request) => (isShowcaseRead(request) ? respondShowcase(request, payload) : request.continue());
  page.on('request', handler);
  return handler;
}

module.exports = { SHOWCASE_MODE, showcasePayload, isShowcaseRead, respondShowcase, installShowcaseStub };
