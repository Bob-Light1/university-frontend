/**
 * @file ConstellationPoster.jsx
 * @description Static SVG rendering of the hero constellation. It paints with the
 * first frame (no script, no network), stays the only rendering when the WebGL
 * scene is not allowed, and is the anchor the scene aligns itself on: the scene
 * reads this element's box, so CSS alone places the system (RTL included).
 */
import { memo, useId, useMemo } from 'react';
import {
  buildLayout, orbitPoint, posterStars, project,
  CORE_RADIUS, SCENE_PALETTE, VIEW_EXTENT,
} from './constellationLayout';

const ORBIT_STEPS = 120;
/** Opacity levels the star field is drawn at — one SVG path each. */
const STAR_LEVELS = Object.freeze([0.35, 0.55, 0.75]);

/**
 * The star field as one path per opacity level, each star a closed pair of arcs.
 * Ninety `<circle>` elements cost the first render (twice: the closing section
 * reuses the poster) and the relayout of every web-font swap on a slow phone;
 * three paths draw the same picture. Opacities snap to the nearest level.
 */
const STAR_PATHS = (() => {
  const paths = STAR_LEVELS.map(() => '');
  for (const { x, y, r, o } of posterStars()) {
    const level = STAR_LEVELS.reduce((best, value, index) => (Math.abs(value - o) < Math.abs(STAR_LEVELS[best] - o) ? index : best), 0);
    const d = r * 2;
    paths[level] += `M${(x - r).toFixed(3)} ${y.toFixed(3)}a${r.toFixed(3)} ${r.toFixed(3)} 0 1 0 ${d.toFixed(3)} 0a${r.toFixed(3)} ${r.toFixed(3)} 0 1 0 ${(-d).toFixed(3)} 0Z`;
  }
  return paths;
})();

/** SVG path of an orbit, projected; `front` keeps the half facing the viewer. */
function orbitPath(orbit, front) {
  const points = [];
  for (let step = 0; step <= ORBIT_STEPS; step += 1) {
    const angle = (step / ORBIT_STEPS) * Math.PI * 2;
    const point = project(orbitPoint(orbit, angle));
    if ((point.depth >= 0) === front) points.push(point);
    else points.push(null);
  }
  let d = '';
  let pen = false;
  for (const point of points) {
    if (!point) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${point.x.toFixed(3)} ${point.y.toFixed(3)}`;
    pen = true;
  }
  return d;
}

/** Hexagonal outline suggesting the faceted core. */
function facetPoints(radius) {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = (index / 6) * Math.PI * 2 + Math.PI / 6;
    return `${(radius * Math.cos(angle)).toFixed(3)},${(radius * Math.sin(angle)).toFixed(3)}`;
  }).join(' ');
}

function ConstellationPoster({ campusCount = 0, className = 'hero3d-anchor', svgRef }) {
  const { orbits, bodies } = useMemo(() => {
    const layout = buildLayout(campusCount);
    return {
      orbits: layout.orbits,
      bodies: layout.orbits.flatMap((orbit) => orbit.bodies.map((body) => ({
        ...body, ...project(orbitPoint(orbit, body.angle)),
      }))),
    };
  }, [campusCount]);
  const { x: ex, y: ey } = VIEW_EXTENT;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gid = (name) => `${uid}-${name}`;
  return <svg ref={svgRef} className={className} viewBox={`${-ex} ${-ey} ${ex * 2} ${ey * 2}`} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={gid('core-glow')}>
        <stop offset="0" stopColor={SCENE_PALETTE.core} stopOpacity=".85" />
        <stop offset=".35" stopColor={SCENE_PALETTE.core} stopOpacity=".28" />
        <stop offset="1" stopColor={SCENE_PALETTE.core} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={gid('halo')}>
        <stop offset="0" stopColor={SCENE_PALETTE.halo} stopOpacity=".22" />
        <stop offset="1" stopColor={SCENE_PALETTE.halo} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={gid('body-glow')}>
        <stop offset="0" stopColor="#fff" stopOpacity=".9" />
        <stop offset=".25" stopColor="#fff" stopOpacity=".35" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={gid('core-fill')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={SCENE_PALETTE.coreEdge} />
        <stop offset="1" stopColor={SCENE_PALETTE.core} />
      </linearGradient>
    </defs>
    <g fill={SCENE_PALETTE.star}>{STAR_PATHS.map((d, index) => <path key={STAR_LEVELS[index]} d={d} opacity={STAR_LEVELS[index]} />)}</g>
    <circle r={ex * 0.92} fill={`url(#${gid('halo')})`} />
    {orbits.map((orbit, index) => <path key={`back-${index}`} d={orbitPath(orbit, false)} fill="none" stroke={SCENE_PALETTE.ring} strokeOpacity=".16" strokeWidth=".018" />)}
    <g stroke={SCENE_PALETTE.stream} strokeWidth=".012" strokeOpacity=".22">
      {bodies.map((body) => <line key={`stream-${body.key}`} x1={body.x} y1={body.y} x2="0" y2="0" />)}
    </g>
    <circle r={CORE_RADIUS * 2.6} fill={`url(#${gid('core-glow')})`} />
    <polygon points={facetPoints(CORE_RADIUS)} fill={`url(#${gid('core-fill')})`} opacity=".92" />
    <polygon points={facetPoints(CORE_RADIUS * 0.58)} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".02" />
    {orbits.map((orbit, index) => <path key={`front-${index}`} d={orbitPath(orbit, true)} fill="none" stroke={SCENE_PALETTE.ring} strokeOpacity=".38" strokeWidth=".022" />)}
    {bodies.map((body) => {
      const color = body.kind === 'role' ? SCENE_PALETTE.roles[body.key] : SCENE_PALETTE.campus;
      const size = body.kind === 'role' ? 0.13 : 0.065;
      const fade = 0.55 + Math.max(-0.45, Math.min(0.45, body.depth / 8));
      return <g key={body.key} transform={`translate(${body.x.toFixed(3)} ${body.y.toFixed(3)})`} opacity={fade.toFixed(2)}>
        <circle r={size * 4} fill={`url(#${gid('body-glow')})`} opacity=".5" />
        <circle r={size} fill={color} />
      </g>;
    })}
  </svg>;
}

export default memo(ConstellationPoster);
