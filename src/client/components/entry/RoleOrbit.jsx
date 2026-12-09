/**
 * @file RoleOrbit.jsx
 * @description Emblem of the sign-in form's side panel: the chosen space's icon
 * as the core of a small orbital system, echoing the home constellation. Its
 * bodies settle into orbit once (a finite entrance, never a loop: the sign-in
 * page carries no continuous animation). Decorative only.
 */

/**
 * @param {object} props
 * @param {React.ElementType} props.icon — MUI icon of the role (or the administrator shield)
 */
export default function RoleOrbit({ icon }) {
  const Icon = icon;
  return <div className="entry-orbit" aria-hidden="true">
    <svg viewBox="-100 -100 200 200" focusable="false">
      <circle className="entry-orbit-ring" r="94" />
      <ellipse className="entry-orbit-ring is-tilted" rx="94" ry="36" transform="rotate(-24)" />
      <ellipse className="entry-orbit-ring is-inner" rx="66" ry="25" transform="rotate(32)" />
      <g className="entry-orbit-bodies">
        <circle cx="94" cy="0" r="5.5" />
        <circle cx="-62" cy="-71" r="3.5" />
        <circle cx="-40" cy="85" r="4.5" className="is-warm" />
      </g>
    </svg>
    <span className="entry-orbit-core"><Icon /></span>
  </div>;
}
