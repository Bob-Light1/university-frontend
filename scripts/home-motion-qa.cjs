/**
 * @file home-motion-qa.cjs
 * @description Browser regression checks for the public home page's interactions:
 * the role tabs (pointer and keyboard, RTL included), the hidden administrator
 * shortcut (click, Enter, Space, touch, expiry), responsive layout in French and
 * Arabic, reduced motion, and section entrances that never leave content hidden;
 * the WebGL hero (poster under reduced motion and on CPU rasterisers, rendering
 * only while on screen, the visitor's pause), the figures' final values, and the
 * mobile sticky call to action.
 *
 * Run with the frontend dev server on port 5173 (HOME_QA_ORIGIN to change it).
 * Needs a sibling backend checkout (Puppeteer and the showcase constants) and
 * Chrome — not a running backend: the showcase read is answered locally.
 * HOME_QA_MUTATE=<key> serves one deliberate defect from MUTATIONS, to prove the
 * matching check can fail (HOME_QA_MUTATE_ADMIN_COUNT=1 is `admin-count`).
 */
/* global require, process, document, location, innerWidth, getComputedStyle, window, localStorage */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const puppeteer = require('../../backend/node_modules/puppeteer-core');
const { showcasePayload, isShowcaseRead, respondShowcase } = require('./qa-showcase-stub.cjs');

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const origin = process.env.HOME_QA_ORIGIN || 'http://127.0.0.1:5173';
const ROLES = ['parent', 'student', 'teacher', 'partner'];
const SCENE_CHUNK = /constellation\.scene/;
const FIGURES = Object.freeze({ students: { value: 1200, approximate: true }, teachers: { value: 85, approximate: false }, campuses: { value: 6, approximate: false } });

/** Deliberate defects: [served module, original text, defective text]. Each one turns exactly one check red. */
const MUTATIONS = Object.freeze({
  'admin-count': ['/footer/Footer.jsx', 'length >= 3', 'length >= 2'],
  'hero-software': ['/hero3d/capability.js', 'return allowSoftware || !software;', 'return true;'],
  'hero-offscreen': ['/hero3d/Hero3D.jsx', 'instance.setActive(entry.isIntersecting)', 'instance.setActive(true)'],
  'hero-pause': ['/hero3d/Hero3D.jsx', 'toggleAttribute(MOTION_PAUSED_ATTRIBUTE, paused)', 'toggleAttribute(MOTION_PAUSED_ATTRIBUTE, false)'],
  'figures-final': ['/sections/FiguresSection.jsx', 'const number = format.format(value);', 'const number = format.format(0);'],
  'sticky-over-footer': ['/sections/StickyCta.jsx', 'const shown = pastHero && !atFooter;', 'const shown = pastHero;'],
  'pause-freezes-entrance': ['/styles/showcase.css', 'animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important', 'animation-play-state:paused!important'],
});
const mutationKey = process.env.HOME_QA_MUTATE_ADMIN_COUNT === '1' ? 'admin-count' : process.env.HOME_QA_MUTATE;
assert(!mutationKey || MUTATIONS[mutationKey], `Unknown mutation ${mutationKey}`);
const mutation = mutationKey && MUTATIONS[mutationKey];

(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome', headless: true, pipe: true, args: ['--no-sandbox', '--disable-dev-shm-usage'], timeout: 90000 });
  const page = await browser.newPage();
  page.setDefaultTimeout(90000);
  let payload = showcasePayload();
  const requested = [];
  await page.setRequestInterception(true);
  page.on('request', async request => {
    requested.push(request.url());
    if (isShowcaseRead(request)) return respondShowcase(request, payload);
    if (mutation && request.url().includes(mutation[0])) {
      const source = await (await fetch(request.url())).text();
      assert(source.includes(mutation[1]), `Mutation ${mutationKey} must match the served module`);
      return request.respond({ status: 200, contentType: 'application/javascript', body: source.replace(mutation[1], mutation[2]) });
    }
    return request.continue();
  });
  // Counts animation frames actually run, whoever requested them.
  await page.evaluateOnNewDocument(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.__frames = 0;
    window.requestAnimationFrame = callback => request(time => { window.__frames += 1; callback(time); });
  });
  const framesPerSecond = async () => {
    const before = await page.evaluate(() => window.__frames);
    await pause(1000);
    return (await page.evaluate(() => window.__frames)) - before;
  };
  const renderer = () => page.$eval('[data-hero-3d]', el => el.getAttribute('data-hero-3d'));
  const runningAnimations = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  // A running scene on a CPU rasteriser keeps the renderer busy, so the network
  // never looks idle to Chrome: those navigations wait for `load` and the page's own markers.
  async function home(lang = 'fr', waitUntil = 'networkidle2') {
    await page.setCookie({ name: 'erp_lang', value: lang, url: origin });
    await page.goto(origin, { waitUntil, timeout: 120000 });
    await page.waitForSelector('[data-testid="product-home"][data-mode="full"]');
    await page.waitForSelector('.product-admin-shortcut');
  }
  const activePanel = () => page.$eval('[role=tabpanel]', el => el.id);

  try {
    // HOME_QA_FROM=hero runs only the hero, figures and sticky checks (mutation runs).
    if (process.env.HOME_QA_FROM !== 'hero') {
      await page.setViewport({ width: 1440, height: 1000 });
      await home();

      // Role tabs: pointer, then arrows / Home / End with roving focus.
      await page.click(`#role-tab-${ROLES[1]}`);
      assert.equal(await activePanel(), `role-panel-${ROLES[1]}`);
      await page.keyboard.press('ArrowRight');
      assert.equal(await activePanel(), `role-panel-${ROLES[2]}`);
      assert.equal(await page.evaluate(() => document.activeElement.id), `role-tab-${ROLES[2]}`, 'focus follows the selected tab');
      await page.keyboard.press('End');
      assert.equal(await activePanel(), `role-panel-${ROLES.at(-1)}`);
      await page.keyboard.press('ArrowRight');
      assert.equal(await activePanel(), `role-panel-${ROLES[0]}`, 'arrows wrap around');
      await page.keyboard.press('End');
      await page.keyboard.press('Home');
      assert.equal(await activePanel(), `role-panel-${ROLES[0]}`);

      // Sections enter once and end fully visible: nothing stays faded or shifted.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await pause(1200);
      assert(await page.$$eval('.product-home section', sections => sections.every(section => getComputedStyle(section).opacity === '1')), 'every section ends fully visible');
      await page.screenshot({ path: '/tmp/home-motion-desktop.png', fullPage: true });

      // Hidden administrator shortcut: three activations within two seconds.
      await page.click('.product-admin-shortcut'); await page.click('.product-admin-shortcut');
      assert.equal(new URL(page.url()).pathname, '/', 'two clicks must not navigate');
      await pause(2100); await page.click('.product-admin-shortcut');
      assert.equal(new URL(page.url()).pathname, '/', 'expired clicks must reset');
      await page.click('.product-admin-shortcut'); await page.click('.product-admin-shortcut');
      await page.waitForFunction(() => location.pathname === '/admin/login');
      for (const key of ['Enter', 'Space']) {
        await home();
        await page.focus('.product-admin-shortcut');
        for (let press = 0; press < 3; press += 1) await page.keyboard.press(key);
        await page.waitForFunction(() => location.pathname === '/admin/login');
      }

      // French and Arabic at four widths: no horizontal overflow.
      for (const lang of ['fr', 'ar']) {
        for (const width of [360, 390, 768, 1440]) {
          await page.setViewport({ width, height: 1000 }); await home(lang);
          await pause(850);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${lang}/${width} overflow`);
          if (lang === 'ar') assert.equal(await page.$eval('html', el => el.dir), 'rtl');
          if (width === 390) await page.screenshot({ path: `/tmp/home-motion-${lang}-mobile.png`, fullPage: true });
        }
      }
      // Still in Arabic: the arrows follow the reading direction.
      await page.focus(`#role-tab-${ROLES[0]}`);
      await page.keyboard.press('ArrowLeft');
      assert.equal(await activePanel(), `role-panel-${ROLES[1]}`, 'in Arabic, ArrowLeft moves forward');

      // Touch activation of the shortcut on a phone.
      await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
      await home();
      await page.$eval('.product-admin-shortcut', el => el.scrollIntoView());
      for (let tap = 0; tap < 3; tap += 1) await page.tap('.product-admin-shortcut');
      await page.waitForFunction(() => location.pathname === '/admin/login');

      // Reduced motion: no running animation, sections never transformed.
      await page.setViewport({ width: 1440, height: 1000 });
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await home(); await pause(500);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await pause(800);
      assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0, 'no running animation');
      assert(await page.$$eval('.product-home section', sections => sections.every(section => !section.style.transform || section.style.transform === 'none')), 'no section moves');
      await page.click(`#role-tab-${ROLES[3]}`);
      assert.equal(await activePanel(), `role-panel-${ROLES[3]}`);

    }

    // WebGL hero under reduced motion: the poster, no scene download, nothing to pause.
    await page.setViewport({ width: 1440, height: 1000 });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    requested.length = 0;
    await home(); await pause(2500);
    assert.equal(await renderer(), 'static', 'reduced motion keeps the poster');
    assert(!requested.some(url => SCENE_CHUNK.test(url)), 'reduced motion never downloads the scene');
    assert.equal(await page.$('[data-testid="home-motion-toggle"]'), null, 'nothing moves, so nothing to pause');
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);

    // A CPU rasteriser (headless Chrome's SwiftShader) keeps the poster and never downloads the scene.
    const heroChecks = [];
    const software = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      return /swiftshader|llvmpipe|softpipe|software/i.test(String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    });
    if (software) {
      requested.length = 0;
      await home(); await pause(3000);
      assert.equal(await renderer(), 'static', 'a CPU rasteriser keeps the poster');
      assert(!requested.some(url => SCENE_CHUNK.test(url)), 'a CPU rasteriser never downloads the scene');
      heroChecks.push('CPU rasteriser keeps the poster without downloading the scene');
    }

    // Forced scene: frames only while the hero is on screen; the visitor's pause holds every loop.
    await page.evaluate(() => { localStorage.setItem('erp_hero3d', 'force'); localStorage.removeItem('erp_motion_paused'); });
    await page.setViewport({ width: 960, height: 700 });
    await home('fr', 'load');
    await page.waitForSelector('[data-hero-3d="webgl"]', { timeout: 60000 });
    assert((await framesPerSecond()) >= 2, 'the scene animates while the hero is on screen');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await pause(1500);
    assert((await framesPerSecond()) <= 1, 'no frame is rendered once the hero is off screen');
    await page.evaluate(() => window.scrollTo(0, 0));
    await pause(800);
    assert((await framesPerSecond()) >= 2, 'the scene resumes when the hero returns');
    await page.click('[data-testid="home-motion-toggle"]');
    await pause(400);
    assert.equal(await page.$eval('[data-testid="home-motion-toggle"]', el => el.getAttribute('aria-pressed')), 'true');
    assert((await framesPerSecond()) <= 1, 'paused: no frame is rendered');
    assert.equal(await runningAnimations(), 0, 'paused: every looping animation holds still');
    await home('fr', 'load'); await pause(1200);
    assert.equal(await page.$eval('[data-testid="home-motion-toggle"]', el => el.getAttribute('aria-pressed')), 'true', 'the pause is remembered');
    assert.equal(await runningAnimations(), 0, 'a remembered pause holds every loop from the first frame');
    assert(await page.$$eval('.hero-word, .showcase-hero-inner > *', els => els.length > 0 && els.every(el => getComputedStyle(el).opacity === '1')), 'a remembered pause never leaves the hero text on its first, invisible keyframe');
    await page.click('[data-testid="home-motion-toggle"]');
    await page.waitForSelector('[data-hero-3d="webgl"]', { timeout: 60000 });
    assert((await framesPerSecond()) >= 2, 'playing again resumes the scene');
    await page.evaluate(() => { localStorage.removeItem('erp_hero3d'); localStorage.removeItem('erp_motion_paused'); });
    heroChecks.push('frames only on screen', 'pause stops frames and loops', 'remembered pause keeps entrances visible');

    // Published figures: the <dd> text is the final formatted value, whatever the odometer shows.
    payload = { ...payload, sections: { ...payload.sections, figures: true }, figures: FIGURES };
    await page.setViewport({ width: 390, height: 844 });
    await home();
    const expected = await page.evaluate(figures => figures.map(value => new Intl.NumberFormat(document.documentElement.lang).format(value)), Object.values(FIGURES).map(figure => figure.value));
    const shown = await page.$$eval('.showcase-figures dd', dds => dds.map(dd => dd.textContent));
    assert.equal(shown.length, expected.length, 'one <dd> per published figure');
    expected.forEach((value, index) => assert(shown[index].includes(value), `figure ${index} reads ${shown[index]}, expected ${value}`));
    await page.$eval('.showcase-figures', el => el.scrollIntoView({ block: 'center' }));
    await page.waitForSelector('.showcase-figures.is-counted', { timeout: 5000 });

    // Mobile sticky call to action: absent over the hero and the footer, reachable in between.
    const sticky = () => page.$eval('[data-testid="home-sticky-cta"]', el => ({ inert: el.inert, visible: getComputedStyle(el).visibility === 'visible' }));
    await page.evaluate(() => window.scrollTo(0, 0)); await pause(700);
    assert.deepEqual(await sticky(), { inert: true, visible: false }, 'no sticky bar over the hero');
    await page.$eval('#spaces', el => el.scrollIntoView({ block: 'start' })); await pause(900);
    assert.deepEqual(await sticky(), { inert: false, visible: true }, 'the sticky bar docks once the hero is gone');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await pause(900);
    assert.deepEqual(await sticky(), { inert: true, visible: false }, 'the sticky bar steps aside for the footer');
    payload = showcasePayload();

    assert.deepEqual(errors, []);
    const earlier = process.env.HOME_QA_FROM === 'hero' ? [] : ['role tabs pointer and keyboard', 'sections end visible', 'triple click', 'expired timing', 'Enter and Space activation', 'touch activation', 'FR/AR at 360/390/768/1440', 'RTL arrow mirroring', 'reduced motion'];
    fs.writeFileSync('/tmp/home-motion-qa-result.json', JSON.stringify({ status: 'passed', checks: [...earlier, 'reduced motion keeps the hero poster', ...heroChecks, 'figures read their final value', 'sticky call to action', 'no page errors'] }, null, 2));
    process.stdout.write(`PASS: ${earlier.length ? 'role tabs, admin shortcut, touch, responsive, RTL, keyboard, reduced motion, ' : ''}WebGL hero, figures and sticky call to action\n`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
