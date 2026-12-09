/**
 * @file vite.config.js
 * @description Frontend build configuration and deployment metadata.
 */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { execSync } from 'child_process'

// Short git hash injected into locale file URLs for cache busting
let buildHash = 'dev';
try {
  buildHash = execSync('git rev-parse --short HEAD').toString().trim();
} catch {
  buildHash = Date.now().toString(36);
}

/** Escape public deployment text before inserting it into HTML. */
const htmlText = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

/**
 * Web fonts never move laid-out text. Fontsource declares `font-display: swap`,
 * which re-lays out the page when a face arrives: on the public home, a CLS of
 * 0.14 and a ~120 ms relayout task on a throttled phone (scripts/home-perf-qa.cjs).
 * `optional` uses a face only if it is ready for the first render; otherwise the
 * system font stays for that page and the downloaded face serves the next one.
 * The fallback differs per platform (Roboto, Segoe UI, SF…), so no
 * metric-adjusted fallback face could remove the shift everywhere.
 */
const fontDisplayOptional = {
  name: 'font-display-optional',
  enforce: 'pre',
  transform(code, id) {
    if (!/[\\/]@fontsource(-variable)?[\\/][^?]*\.css(\?|$)/.test(id)) return null;
    const css = code.replace(/font-display:\s*swap/g, 'font-display: optional');
    if (css === code && code.includes('@font-face')) this.error(`${id}: no "font-display: swap" left to override`);
    return { code: css, map: null };
  },
};

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  const name = String(env.VITE_BRAND_NAME || '').trim() || 'Wewigo';
  // Link previews (WhatsApp, Facebook…) never run JavaScript: the establishment
  // name must be in the HTML itself when the deployment configures it.
  const institution = String(env.VITE_INSTITUTION_NAME || '').trim();
  const title = institution ? `${institution} — Digital campus` : `${name} — Academic management`;
  const description = institution
    ? `Results, timetables, payments and school life at ${institution}, in one secure space for students and families.`
    : 'Academic operations, finances and campus teams in one connected workspace.';
  return {
  plugins: [react(), fontDisplayOptional, {
    name: 'deployment-brand-metadata',
    transformIndexHtml(html) {
      return html.replace('<title>Wewigo</title>', `<title>${htmlText(title)}</title>`)
        .replace('</head>', `<meta name="description" content="${htmlText(description)}"><meta property="og:title" content="${htmlText(title)}"><meta property="og:description" content="${htmlText(description)}"><meta property="og:type" content="website"></head>`);
    },
  }],
  define: {
    // Available in code as import.meta.env.VITE_BUILD_HASH
    'import.meta.env.VITE_BUILD_HASH': JSON.stringify(buildHash),
  },
};
})
