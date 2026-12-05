/**
 * @file home-motion-qa.cjs
 * @description Browser regression checks for the public home page's interactions:
 * the role tabs (pointer and keyboard, RTL included), the hidden administrator
 * shortcut (click, Enter, Space, touch, expiry), responsive layout in French and
 * Arabic, reduced motion, and section entrances that never leave content hidden.
 *
 * Run with the frontend dev server on port 5173 (HOME_QA_ORIGIN to change it).
 * Needs a sibling backend checkout (Puppeteer and the showcase constants) and
 * Chrome — not a running backend: the showcase read is answered locally.
 * HOME_QA_MUTATE_ADMIN_COUNT=1 serves a shortcut that opens after two
 * activations, to prove the "two clicks must not navigate" check can fail.
 */
/* global require, process, document, location, innerWidth, getComputedStyle, window */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const puppeteer = require('../../backend/node_modules/puppeteer-core');
const { showcasePayload, isShowcaseRead, respondShowcase } = require('./qa-showcase-stub.cjs');

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const origin = process.env.HOME_QA_ORIGIN || 'http://127.0.0.1:5173';
const ROLES = ['parent', 'student', 'teacher', 'partner'];

(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome', headless: true, pipe: true, args: ['--no-sandbox', '--disable-dev-shm-usage'], timeout: 90000 });
  const page = await browser.newPage();
  page.setDefaultTimeout(90000);
  const payload = showcasePayload();
  await page.setRequestInterception(true);
  page.on('request', async request => {
    if (isShowcaseRead(request)) return respondShowcase(request, payload);
    if (process.env.HOME_QA_MUTATE_ADMIN_COUNT === '1' && request.url().includes('/footer/Footer.jsx')) {
      const source = await (await fetch(request.url())).text();
      assert(source.includes('length >= 3'), 'Mutation must match the served shortcut');
      return request.respond({ status: 200, contentType: 'application/javascript', body: source.replace('length >= 3', 'length >= 2') });
    }
    return request.continue();
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  async function home(lang = 'fr') {
    await page.setCookie({ name: 'erp_lang', value: lang, url: origin });
    await page.goto(origin, { waitUntil: 'networkidle2', timeout: 120000 });
    await page.waitForSelector('[data-testid="product-home"][data-mode="full"]');
    await page.waitForSelector('.product-admin-shortcut');
  }
  const activePanel = () => page.$eval('[role=tabpanel]', el => el.id);

  try {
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
    assert.deepEqual(errors, []);
    fs.writeFileSync('/tmp/home-motion-qa-result.json', JSON.stringify({ status: 'passed', checks: ['role tabs pointer and keyboard', 'sections end visible', 'triple click', 'expired timing', 'Enter and Space activation', 'touch activation', 'FR/AR at 360/390/768/1440', 'RTL arrow mirroring', 'reduced motion', 'no page errors'] }, null, 2));
    process.stdout.write('PASS: role tabs, admin shortcut, touch, responsive, RTL, keyboard and reduced motion\n');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
