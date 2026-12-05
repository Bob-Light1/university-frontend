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
  plugins: [react(), {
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
