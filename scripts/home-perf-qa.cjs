/**
 * @file home-perf-qa.cjs
 * @description Loading performance of the public entry pages (`/`, `/login`)
 * on a **production build**, under two profiles:
 *
 * - `mobile` — 390×844 at DPR 2, "Fast 3G" network and CPU slowed ×4: the
 *   entry-level Android phone the public pages are budgeted for;
 * - `desktop` — 1440×900, no throttling.
 *
 * Per page and profile it records, over several cold loads (median kept):
 * Largest Contentful Paint and **which element** it was, Cumulative Layout
 * Shift, and long tasks (count and total blocking time beyond 50 ms each).
 *
 * Assertions — the rules of `public-entry-redesign.md` §7:
 * - the LCP element is text, never the hero canvas, its SVG poster or an image;
 * - CLS stays within the "good" Core Web Vitals bound (≤ 0.1);
 * - `mobile`, when `HOME_PERF_BASELINE_DIST` names a build of the previous
 *   presentation: LCP and total blocking time may not regress beyond a stated
 *   tolerance. Its absolute LCP is reported, not asserted: on "Fast 3G" it is
 *   dominated by the application bundle every route shares;
 * - `desktop`: LCP within the "good" bound (≤ 2.5 s). A relative check there
 *   would measure noise — sub-second LCPs move by ±300 ms between cold loads
 *   of the same build.
 *
 * The harness exists because its first run found what reading the code had
 * not: a delayed fade on the mobile LCP paragraph, a blur filter repainted
 * every frame, a sign-in title faded in on the compositor (never recorded as
 * painted until a later repaint) and ~60 kB of Arabic and Cyrillic fonts
 * fetched on English pages by the language selector.
 *
 * Headless Chrome renders WebGL in software, which the capability gate refuses
 * (`capability.js`): these figures therefore measure the static poster path —
 * the path of every visitor the gate turns away.
 *
 * Each build is served by this script **with gzip**, as a production host
 * would: `vite preview` sends JS and CSS uncompressed, which inflates exactly
 * the bytes a redesign adds and blames them for a delay production does not
 * have. Run from the frontend root:
 *
 *   npx vite build
 *   HOME_PERF_BASELINE_DIST=../path/to/previous/dist node scripts/home-perf-qa.cjs
 *
 * `HOME_PERF_DIST` (default `dist`), `HOME_PERF_RUNS` (default 5). For a targeted
 * measurement, `HOME_PERF_PROFILES` (`mobile,desktop`) and `HOME_PERF_ROUTES`
 * (`/,/login`) narrow the matrix; the gate is the full matrix. The showcase
 * read is answered locally; no backend is needed.
 */
'use strict';

/* global require, process, window, document, PerformanceObserver, URL */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');
const puppeteer = require('../../backend/node_modules/puppeteer-core');
const { showcasePayload, isShowcaseRead, respondShowcase } = require('./qa-showcase-stub.cjs');

const DIST = path.resolve(process.env.HOME_PERF_DIST || 'dist');
const BASELINE_DIST = process.env.HOME_PERF_BASELINE_DIST ? path.resolve(process.env.HOME_PERF_BASELINE_DIST) : '';
const RUNS = Number(process.env.HOME_PERF_RUNS || 5);
const listEnv = (name, fallback) => Object.freeze((process.env[name] || fallback).split(',').map((item) => item.trim()).filter(Boolean));
const PAGES = listEnv('HOME_PERF_ROUTES', '/,/login');
/*
 * LCP is read once the page has finished loading: network idle for NETWORK_IDLE_MS,
 * then SETTLE_MS for the last paints. `load` alone is no end point — the route
 * chunks are lazy and do not delay it — and a fixed delay after it truncated
 * the baseline's mobile /login, whose page paints at ~9 s on "Fast 3G": it was
 * credited a 5.5 s LCP taken on the shell around the still-loading page.
 */
const NETWORK_IDLE_MS = 1000;
const SETTLE_MS = 3000;
const CLS_GOOD = 0.1;
const LCP_GOOD_MS = 2500;
/** Tolerated regression against the baseline build (measurement noise included). */
const TOLERANCE = Object.freeze({ lcpMs: 250, lcpRatio: 0.1, tbtMs: 150 });
const TEXT_TAGS = new Set(['H1', 'H2', 'H3', 'P', 'SPAN', 'A', 'BUTTON', 'LI', 'DD', 'DT', 'LABEL', 'DIV']);
const FIGURES = Object.freeze({ students: { value: 1200, approximate: true }, teachers: { value: 85, approximate: false } });

const ALL_PROFILES = Object.freeze({
  mobile: { viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, cpu: 4, network: 'Fast 3G', relative: true },
  desktop: { viewport: { width: 1440, height: 900 }, cpu: 1, network: null, relative: false },
});
const PROFILES = Object.freeze(Object.fromEntries(listEnv('HOME_PERF_PROFILES', Object.keys(ALL_PROFILES).join(','))
  .map((name) => { assert(ALL_PROFILES[name], `unknown profile ${name}`); return [name, ALL_PROFILES[name]]; })));

const TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
});
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest']);

/**
 * Serve a build as a production host would: gzip for text, SPA fallback to
 * `index.html`, nothing outside the build directory.
 * @returns {Promise<{ origin: string, close: Function }>}
 */
async function serveBuild(root) {
  assert(fs.existsSync(path.join(root, 'index.html')), `${root} is not a built frontend (no index.html)`);
  const gzipped = new Map();
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://local').pathname);
    let file = path.join(root, path.normalize(pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    const extension = path.extname(file);
    const headers = { 'Content-Type': TYPES[extension] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    let body = fs.readFileSync(file);
    if (COMPRESSIBLE.has(extension) && /\bgzip\b/.test(request.headers['accept-encoding'] || '')) {
      if (!gzipped.has(file)) gzipped.set(file, zlib.gzipSync(body, { level: 6 }));
      body = gzipped.get(file);
      headers['Content-Encoding'] = 'gzip';
    }
    response.writeHead(200, headers);
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((resolve) => server.close(resolve)) };
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

/** Installed before any script of the page runs; collects the three metrics. */
function observePerformance() {
  window.__perf = { lcp: 0, lcpElement: '', cls: 0, longTasks: [] };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      window.__perf.lcp = entry.startTime;
      const element = entry.element;
      window.__perf.lcpElement = element
        ? `${element.tagName}${element.className && typeof element.className === 'string' ? '.' + element.className.trim().split(/\s+/).join('.') : ''}`
        : '(removed)';
      window.__perf.lcpTag = element ? element.tagName : '';
      window.__perf.lcpInCanvas = Boolean(element && (element.closest('canvas, svg') || element.tagName === 'IMG'));
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__perf.cls += entry.value;
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) window.__perf.longTasks.push(entry.duration);
  }).observe({ type: 'longtask', buffered: true });
}

async function measure(browser, origin, route, profile) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const payload = { ...showcasePayload(), sections: { ...showcasePayload().sections, figures: true }, figures: FIGURES };
  await page.setRequestInterception(true);
  page.on('request', (request) => (isShowcaseRead(request) ? respondShowcase(request, payload) : request.continue()));
  await page.evaluateOnNewDocument(observePerformance);
  await page.setViewport(profile.viewport);
  if (profile.cpu > 1) await page.emulateCPUThrottling(profile.cpu);
  if (profile.network) await page.emulateNetworkConditions(puppeteer.PredefinedNetworkConditions[profile.network]);
  await page.goto(origin + route, { waitUntil: 'load', timeout: 120000 });
  await page.waitForNetworkIdle({ idleTime: NETWORK_IDLE_MS, timeout: 120000 });
  await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
  const perf = await page.evaluate(() => {
    // LCP stops at the first input; reading it here closes the window explicitly.
    const { lcp, lcpElement, lcpTag, lcpInCanvas, cls, longTasks } = window.__perf;
    const renderer = document.querySelector('[data-hero-3d]')?.getAttribute('data-hero-3d') ?? null;
    return { lcp, lcpElement, lcpTag, lcpInCanvas, cls, longTasks, renderer };
  });
  await context.close();
  return {
    ...perf,
    errors,
    tbt: perf.longTasks.reduce((sum, duration) => sum + Math.max(duration - 50, 0), 0),
  };
}

async function sample(browser, origin, route, profile) {
  const runs = [];
  for (let i = 0; i < RUNS; i += 1) runs.push(await measure(browser, origin, route, profile));
  const lcp = median(runs.map((run) => run.lcp));
  return {
    lcp,
    cls: Math.max(...runs.map((run) => run.cls)),
    tbt: median(runs.map((run) => run.tbt)),
    longTasks: median(runs.map((run) => run.longTasks.length)),
    lcpElements: [...new Set(runs.map((run) => run.lcpElement))],
    lcpTags: [...new Set(runs.map((run) => run.lcpTag))],
    lcpInCanvas: runs.some((run) => run.lcpInCanvas),
    renderer: runs[0].renderer,
    errors: runs.flatMap((run) => run.errors),
  };
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome',
    headless: true,
    pipe: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    timeout: 90000,
  });
  const report = [];
  const served = await serveBuild(DIST);
  const previous = BASELINE_DIST ? await serveBuild(BASELINE_DIST) : null;
  try {
    for (const [name, profile] of Object.entries(PROFILES)) {
      for (const route of PAGES) {
        const current = await sample(browser, served.origin, route, profile);
        const baseline = previous ? await sample(browser, previous.origin, route, profile) : null;
        report.push({ profile: name, route, current, baseline });
        const line = (label, result) =>
          `${label.padEnd(8)} LCP ${Math.round(result.lcp)} ms (${result.lcpElements.join(' | ')}) · CLS ${result.cls.toFixed(3)} · TBT ${Math.round(result.tbt)} ms · long tasks ${result.longTasks}`;
        console.log(`\n[${name}] ${route}  renderer=${current.renderer ?? 'n/a'}`);
        console.log(line('current', current));
        if (baseline) console.log(line('baseline', baseline));
      }
    }

    // Every pair is judged before failing, so one run reports every regression rather than the first.
    const failures = [];
    const check = (ok, message) => { if (!ok) failures.push(message); };
    for (const { profile, route, current, baseline } of report) {
      const where = `${profile} ${route}`;
      check(current.errors.length === 0, `${where}: no page error (${current.errors.join(' | ')})`);
      check(!current.lcpInCanvas, `${where}: the LCP element is never the canvas, the poster or an image (${current.lcpElements})`);
      check(current.lcpTags.every((tag) => TEXT_TAGS.has(tag)), `${where}: the LCP element is text (${current.lcpElements})`);
      check(current.cls <= CLS_GOOD, `${where}: CLS ${current.cls.toFixed(3)} ≤ ${CLS_GOOD}`);
      if (!PROFILES[profile].relative) {
        check(current.lcp <= LCP_GOOD_MS, `${where}: LCP ${Math.round(current.lcp)} ms ≤ ${LCP_GOOD_MS} ms`);
      } else if (baseline) {
        const lcpBudget = Math.max(baseline.lcp * (1 + TOLERANCE.lcpRatio), baseline.lcp + TOLERANCE.lcpMs);
        check(current.lcp <= lcpBudget, `${where}: LCP ${Math.round(current.lcp)} ms within ${Math.round(lcpBudget)} ms of the baseline`);
        check(current.tbt <= baseline.tbt + TOLERANCE.tbtMs, `${where}: TBT ${Math.round(current.tbt)} ms within ${TOLERANCE.tbtMs} ms of the baseline`);
      }
    }
    if (failures.length) throw new Error(`FAIL (${failures.length}):\n- ${failures.join('\n- ')}`);
    console.log(`\nPASS: ${report.length} page/profile pairs, ${RUNS} cold loads each${previous ? ', compared with the baseline' : ''}`);
  } finally {
    await browser.close();
    await served.close();
    await previous?.close();
  }
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
