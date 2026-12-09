/**
 * @file constellationLayout.js
 * @description Deterministic geometry of the "Constellation" hero, shared by the
 * static SVG poster and the WebGL scene so both draw the same composition.
 *
 * The institution is a core at the origin. Two inner orbits carry the four role
 * spaces the page documents; the outer orbit carries one body per real campus of
 * the public payload. Nothing here is decorative data: the counts come from the
 * page, only the star field is ornamental.
 *
 * Orbits lie in their local XZ plane, are tilted around Z by `tiltZ`, then the
 * whole system is tilted around X by `SYSTEM_TILT` — the rotation order three.js
 * applies to the scene graph, so the poster's projection matches the scene at t=0.
 */

/** Role spaces carried by the inner orbits, in the page's tab order. */
export const ROLE_KEYS = Object.freeze(['parent', 'student', 'teacher', 'partner']);

/** Upper bound of campus bodies drawn (the payload itself caps the list at 60). */
export const MAX_CAMPUS_BODIES = 60;

/** Tilt of the orbital plane toward the viewer (radians): ellipses at ~0.37 ratio. */
export const SYSTEM_TILT = 0.38;

/** Radius of the institution core, in layout units. */
export const CORE_RADIUS = 0.85;

/** Half extent of the poster's view box: the composition fits in ±5 × ±3.6. */
export const VIEW_EXTENT = Object.freeze({ x: 5, y: 3.6 });

/** Palette of the hero scene. The hero is a night band in both themes. */
export const SCENE_PALETTE = Object.freeze({
  core: '#ff9a62',
  coreEdge: '#ffd9bd',
  halo: '#5fd4c4',
  ring: '#9fc3d9',
  stream: '#ffc59e',
  star: '#dbe9f5',
  campus: '#8fe3d4',
  roles: Object.freeze({ parent: '#ff9a62', student: '#7cc4ff', teacher: '#ffd36e', partner: '#9be7c4' }),
});

/** Seeded PRNG (mulberry32): the same seed always yields the same sky. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Orbits and bodies for a given number of campuses.
 * @param {number} campusCount
 * @returns {{ orbits: Array<{ radius: number, tiltZ: number, speed: number,
 *   bodies: Array<{ kind: 'role'|'campus', key: string, angle: number }> }> }}
 */
export function buildLayout(campusCount = 0) {
  const count = Math.max(0, Math.min(MAX_CAMPUS_BODIES, Math.floor(campusCount)));
  const random = seededRandom(0x5eed + count);
  const campusBodies = Array.from({ length: count }, (_, index) => ({
    kind: 'campus',
    key: `campus-${index}`,
    angle: ((index + 0.5) / count) * Math.PI * 2 + (random() - 0.5) * (Math.PI / Math.max(count, 3)) * 0.6,
  }));
  return {
    orbits: [
      { radius: 2.05, tiltZ: 0.22, speed: 0.13, bodies: [
        { kind: 'role', key: ROLE_KEYS[0], angle: 0.35 },
        { kind: 'role', key: ROLE_KEYS[1], angle: 0.35 + Math.PI },
      ] },
      { radius: 2.95, tiltZ: -0.16, speed: 0.085, bodies: [
        { kind: 'role', key: ROLE_KEYS[2], angle: 1.95 },
        { kind: 'role', key: ROLE_KEYS[3], angle: 1.95 + Math.PI },
      ] },
      { radius: 4.15, tiltZ: 0.07, speed: 0.032, bodies: campusBodies },
    ],
  };
}

/**
 * Position of a point of an orbit, in system space (before the system tilt).
 * Spin around the orbit normal first, then the orbit's own tilt around Z.
 */
export function orbitPoint(orbit, angle) {
  const x0 = orbit.radius * Math.cos(angle);
  const z0 = orbit.radius * Math.sin(angle);
  const cos = Math.cos(orbit.tiltZ);
  const sin = Math.sin(orbit.tiltZ);
  return { x: x0 * cos, y: x0 * sin, z: z0 };
}

/**
 * Orthographic projection used by the poster: system tilt around X, SVG y down.
 * @returns {{ x: number, y: number, depth: number }} depth > 0 = toward the viewer
 */
export function project({ x, y, z }) {
  const cos = Math.cos(SYSTEM_TILT);
  const sin = Math.sin(SYSTEM_TILT);
  return { x, y: -(y * cos - z * sin), depth: y * sin + z * cos };
}

/**
 * Background stars for the poster, inside the view box.
 * @returns {Array<{ x: number, y: number, r: number, o: number }>}
 */
export function posterStars(total = 90) {
  const random = seededRandom(0xc0ffee);
  return Array.from({ length: total }, () => ({
    x: (random() * 2 - 1) * VIEW_EXTENT.x,
    y: (random() * 2 - 1) * VIEW_EXTENT.y,
    r: 0.012 + random() * 0.028,
    o: 0.25 + random() * 0.6,
  }));
}
