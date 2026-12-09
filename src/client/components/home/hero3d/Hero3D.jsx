/**
 * @file Hero3D.jsx
 * @description The hero's constellation: the static poster first, then — only
 * when the capability gate allows it — the WebGL scene, downloaded after the
 * first paint and faded in over the poster.
 *
 * `data-hero-3d` states which renderer is active (`static` | `webgl`) so the
 * browser harnesses can assert the gate. The pause control (WCAG 2.2.2) stops
 * the scene and every decorative animation of the surrounding page, and is
 * remembered for the visitor.
 */
import { useEffect, useRef, useState } from 'react';
import { PauseRounded, PlayArrowRounded } from '@mui/icons-material';
import ConstellationPoster from './ConstellationPoster';
import { hero3dOverride, prefersReducedMotion, shouldRender3D } from './capability';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';
import './hero3d.css';

export const HERO_RENDERER = Object.freeze({ STATIC: 'static', WEBGL: 'webgl' });

/** Attribute set on the page root while the visitor keeps the motion paused. */
export const MOTION_PAUSED_ATTRIBUTE = 'data-motion-paused';

const PAUSE_STORAGE_KEY = 'erp_motion_paused';

function storedPause() {
  try {
    return window.localStorage.getItem(PAUSE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function storePause(paused) {
  try {
    window.localStorage.setItem(PAUSE_STORAGE_KEY, paused ? '1' : '0');
  } catch {
    /* storage unavailable: the choice lasts for this page only */
  }
}

/** Run `callback` once the browser is idle (or soon, where idle callbacks do not exist). */
function whenIdle(callback) {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(callback, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 400);
  return () => window.clearTimeout(id);
}

/**
 * @param {object} props
 * @param {number} [props.campusCount] — real campuses of the payload
 * @param {number} [props.settleAfter] — seconds before the scene holds still (sign-in pages)
 * @param {string} [props.pageSelector] — page root that receives the pause attribute
 * @param {string} [props.className]
 */
export default function Hero3D({ campusCount = 0, settleAfter = 0, pageSelector = '.product-home', className = '' }) {
  const host = useRef(null);
  const canvas = useRef(null);
  const poster = useRef(null);
  const scene = useRef(null);
  const [renderer, setRenderer] = useState(HERO_RENDERER.STATIC);
  const [paused, setPaused] = useState(storedPause);
  const [reduced] = useState(prefersReducedMotion);

  useEffect(() => {
    let cancelled = false;
    let detach = () => {};
    const stage = host.current;
    const section = stage?.parentElement;

    const mount = ({ mountConstellation }) => {
      if (cancelled || !canvas.current || !stage) return;
      const instance = mountConstellation(canvas.current, {
        campusCount,
        anchor: poster.current,
        settleAfter,
        adaptive: hero3dOverride() !== 'force',
        onReady: () => { if (!cancelled) setRenderer(HERO_RENDERER.WEBGL); },
        onDegrade: () => {
          scene.current?.dispose();
          scene.current = null;
          detach();
          if (!cancelled) setRenderer(HERO_RENDERER.STATIC);
        },
      });
      if (!instance) return;
      scene.current = instance;
      instance.setPaused(storedPause());

      let frame = 0;
      const onPointer = (event) => {
        const box = stage.getBoundingClientRect();
        instance.setPointer(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1);
      };
      const onScroll = () => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const box = stage.getBoundingClientRect();
          const progress = Math.min(Math.max(-box.top / Math.max(box.height, 1), 0), 1);
          instance.setScroll(progress);
          stage.style.setProperty('--hero-scroll', progress.toFixed(3));
        });
      };
      const visibility = new IntersectionObserver(([entry]) => instance.setActive(entry.isIntersecting));
      visibility.observe(stage);
      section?.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      detach = () => {
        visibility.disconnect();
        section?.removeEventListener('pointermove', onPointer);
        window.removeEventListener('scroll', onScroll);
        cancelAnimationFrame(frame);
        stage.style.removeProperty('--hero-scroll');
      };
    };

    // The gate creates a WebGL context — tens of milliseconds on a slow phone,
    // hundreds in a software renderer. Probing at idle keeps it off the first paint.
    const cancelIdle = whenIdle(() => {
      if (cancelled || !shouldRender3D()) return;
      import('./constellation.scene').then(mount).catch(() => {
        /* chunk unavailable (offline, blocked): the poster stays */
      });
    });
    return () => {
      cancelled = true;
      cancelIdle();
      detach();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [campusCount, settleAfter]);

  useEffect(() => {
    scene.current?.setPaused(paused);
    host.current?.closest(pageSelector)?.toggleAttribute(MOTION_PAUSED_ATTRIBUTE, paused);
  }, [paused, renderer, pageSelector]);

  const toggle = () => {
    storePause(!paused);
    setPaused(!paused);
  };

  return <div ref={host} className={`hero3d ${className}`.trim()} data-hero-3d={renderer}>
    <ConstellationPoster campusCount={campusCount} svgRef={poster} />
    <canvas ref={canvas} className="hero3d-canvas" aria-hidden="true" />
    {!reduced && !settleAfter && <MotionToggle paused={paused} onToggle={toggle} />}
  </div>;
}

/**
 * The visitor's pause (WCAG 2.2.2). Its own component so that the `home`
 * namespace is loaded only where the control exists: the sign-in pages' ambient
 * scene settles by itself and renders none.
 */
function MotionToggle({ paused, onToggle }) {
  const { t } = useAppTranslation('home');
  const label = t(paused ? 'hero.motionPlay' : 'hero.motionPause');
  return <button type="button" className="hero3d-motion" data-testid="home-motion-toggle"
    aria-pressed={paused} aria-label={label} title={label} onClick={onToggle}>
    {paused ? <PlayArrowRounded fontSize="small" /> : <PauseRounded fontSize="small" />}
  </button>;
}
