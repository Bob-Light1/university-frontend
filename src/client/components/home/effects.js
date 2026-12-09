/**
 * @file effects.js
 * @description Pointer effects shared by the public pages. Each one is a pure
 * enhancement: it runs only for a fine pointer that can hover, never under
 * reduced motion, and writes styles directly (no React re-render per move).
 */
import { useEffect, useState } from 'react';

const SEEN_THRESHOLDS = [0, 0.1, 0.2, 0.3, 0.4, 0.5];

/**
 * Whether an element has entered the view at least once — or been scrolled
 * past. Entrance states (an odometer at zero, an empty receipt) must never stay
 * on screen because a fast scroll or a slow device skipped the moment the
 * element was in view: leaving through the top counts as seen.
 * @param {{ current: Element | null }} target
 * @param {number} [amount] — share of the element (or of the viewport, for tall
 *   elements) that must be visible
 * @returns {boolean}
 */
export function useSeen(target, amount = 0.25) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = target.current;
    if (!element || seen) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      const viewport = entry.rootBounds?.height ?? window.innerHeight;
      const visible = entry.isIntersecting
        && (entry.intersectionRatio >= amount || entry.intersectionRect.height >= viewport * amount);
      const passed = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
      if (visible || passed) {
        observer.disconnect();
        setSeen(true);
      }
    }, { threshold: SEEN_THRESHOLDS });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target, amount, seen]);
  return seen;
}

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** Whether pointer effects may run on this device. */
function pointerEffectsAllowed() {
  return typeof window !== 'undefined'
    && window.matchMedia?.(FINE_POINTER).matches
    && !window.matchMedia?.(REDUCED_MOTION).matches;
}

/**
 * Magnetic element: it leans toward the pointer while the pointer is near.
 * @param {{ current: HTMLElement | null }} target
 * @param {number} [strength] — share of the pointer offset followed (0–1)
 */
export function useMagnetic(target, strength = 0.22) {
  useEffect(() => {
    const element = target.current;
    if (!element || !pointerEffectsAllowed()) return undefined;
    const move = (event) => {
      const box = element.getBoundingClientRect();
      const x = (event.clientX - (box.left + box.width / 2)) * strength;
      const y = (event.clientY - (box.top + box.height / 2)) * strength;
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const leave = () => { element.style.transform = ''; };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', leave);
    return () => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', leave);
      leave();
    };
  }, [target, strength]);
}

/**
 * Spotlight: children matching `selector` receive `--spot-x` / `--spot-y`
 * (pointer position inside each card), for CSS to paint a light that follows.
 * @param {{ current: HTMLElement | null }} container
 * @param {string} selector
 */
export function useSpotlight(container, selector) {
  useEffect(() => {
    const root = container.current;
    if (!root || !pointerEffectsAllowed()) return undefined;
    const move = (event) => {
      const card = event.target.closest?.(selector);
      if (!card || !root.contains(card)) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${(event.clientX - box.left).toFixed(0)}px`);
      card.style.setProperty('--spot-y', `${(event.clientY - box.top).toFixed(0)}px`);
    };
    root.addEventListener('pointermove', move);
    return () => root.removeEventListener('pointermove', move);
  }, [container, selector]);
}

/**
 * Tilt: children matching `selector` lean toward the pointer in 3D
 * (`--tilt-x` / `--tilt-y`, in degrees), and settle back when it leaves.
 * @param {{ current: HTMLElement | null }} container
 * @param {string} selector
 * @param {number} [maxDegrees]
 */
export function useTilt(container, selector, maxDegrees = 6) {
  useEffect(() => {
    const root = container.current;
    if (!root || !pointerEffectsAllowed()) return undefined;
    const move = (event) => {
      const card = event.target.closest?.(selector);
      if (!card || !root.contains(card)) return;
      const box = card.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width - 0.5) * 2;
      const y = ((event.clientY - box.top) / box.height - 0.5) * 2;
      card.style.setProperty('--tilt-x', `${(-y * maxDegrees).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${(x * maxDegrees).toFixed(2)}deg`);
    };
    const leave = (event) => {
      const card = event.target.closest?.(selector);
      if (!card || card.contains(event.relatedTarget)) return;
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
    };
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerout', leave);
    return () => {
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerout', leave);
    };
  }, [container, selector, maxDegrees]);
}
