/**
 * @file EntrySky.jsx
 * @description The night band shared by the sign-in, administrator sign-in and
 * account-activation pages: the home page's constellation in its ambient preset
 * — it settles after a few seconds, so nothing keeps moving on a page where
 * people type a password — above a horizon that the page's card overlaps.
 *
 * Children sit on the band's solid night colour, which is what the contrast
 * checks compose against; the gradients only add light on top. Mount it once per
 * page and keep it mounted across steps: the WebGL context is not rebuilt when
 * the visitor goes from the role picker to the form and back.
 */
import Hero3D from '../home/hero3d/Hero3D';
import '../../styles/entry.css';

/** Seconds of motion before the ambient constellation holds still. */
const AMBIENT_SECONDS = 6;

/**
 * @param {object} props
 * @param {React.ReactNode} [props.children] — copy set on the band (a page title)
 * @param {'band'|'backdrop'|'full'} [props.variant] — band with copy, empty band behind a card, or the whole page
 * @param {string} [props.pageSelector] — page root, for the motion attribute
 */
export default function EntrySky({ children, variant = 'band', pageSelector }) {
  return <div className={`entry-sky is-${variant}`}>
    <Hero3D campusCount={0} settleAfter={AMBIENT_SECONDS} pageSelector={pageSelector} className="entry-sky-art" />
    {children && <div className="entry-sky-copy">{children}</div>}
  </div>;
}
