/**
 * @file capability.js
 * @description Whether the visitor's device should download and run the WebGL
 * hero. Every refusal keeps the static poster, which carries the same
 * composition: the 3D scene is an enhancement, never content.
 *
 * Refused for: reduced motion, data saver, 2G-class networks, small memory or
 * few cores (when the browser exposes them), framed pages (the ADMIN live
 * preview), and devices that cannot create a hardware-accelerated WebGL2
 * context (a CPU rasteriser such as SwiftShader or llvmpipe is refused too).
 */

/** Whether the visitor asked the system for reduced motion. */
export function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** Per-viewer override: `off` never loads the scene, `force` skips the device heuristics. */
export const HERO_3D_STORAGE_KEY = 'erp_hero3d';

/** The visitor's stored override (`off` | `force`), or null. */
export function hero3dOverride() {
  try {
    return window.localStorage.getItem(HERO_3D_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * CPU rasterisers. `failIfMajorPerformanceCaveat` does not catch them all
 * (Chrome serves SwiftShader without the caveat in some configurations), and
 * on them the scene is a slideshow that would only cost the download.
 */
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render driver/i;

/** The context's renderer name; Chrome masks `RENDERER` and needs the debug extension. */
function rendererName(context) {
  const name = String(context.getParameter(context.RENDERER) ?? '');
  if (!/^webkit webgl$/i.test(name)) return name;
  const debug = context.getExtension('WEBGL_debug_renderer_info');
  return debug ? String(context.getParameter(debug.UNMASKED_RENDERER_WEBGL) ?? '') : name;
}

/**
 * Whether a hardware WebGL2 context can be created; the probe context is
 * released at once. A software-rendered one is refused unless the viewer forced the scene.
 */
function supportsWebGL2(allowSoftware) {
  try {
    const probe = document.createElement('canvas');
    const context = probe.getContext('webgl2', { failIfMajorPerformanceCaveat: !allowSoftware });
    if (!context) return false;
    const software = SOFTWARE_RENDERER.test(rendererName(context));
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return allowSoftware || !software;
  } catch {
    return false;
  }
}

/**
 * @returns {boolean} true when the WebGL hero may be loaded on this device.
 */
export function shouldRender3D() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.self !== window.top) return false;
  if (prefersReducedMotion()) return false;
  const override = hero3dOverride();
  if (override === 'off') return false;
  if (override === 'force') return supportsWebGL2(true);
  const { connection, deviceMemory, hardwareConcurrency } = navigator;
  if (connection?.saveData) return false;
  if (/(^|-)2g$/.test(connection?.effectiveType ?? '')) return false;
  if (deviceMemory && deviceMemory < 4) return false;
  if (hardwareConcurrency && hardwareConcurrency < 4) return false;
  return supportsWebGL2(false);
}
