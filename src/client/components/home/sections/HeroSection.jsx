/**
 * @file HeroSection.jsx
 * @description Opening of the institution showcase: a night band with the
 * institution's constellation, who the school is, and the two actions that
 * matter — enroll a child, or sign in.
 *
 * The title is revealed word by word, but its text content is exactly the
 * translated (or ADMIN-written) title: the words are spans, the spaces stay
 * text nodes. The institution's name, when the title contains it, is lit.
 */
import { useMemo, useRef } from 'react';
import { Check, KeyboardArrowDown } from '@mui/icons-material';
import CustomText from './CustomText';
import EnrollAction from './EnrollAction';
import SignInAction from './SignInAction';
import Hero3D from '../hero3d/Hero3D';
import { customText } from '../showcaseModel';
import { useMagnetic } from '../effects';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

/**
 * Tokens of a title: words (spans) and the whitespace between them (text).
 * Words are cut on whitespace only, so punctuation stays with its word ("Horizon,"
 * never wraps before its comma); the part of a word inside the highlighted name
 * is marked as lit.
 * @returns {Array<{ space: boolean, index: number, parts: Array<{ text: string, lit: boolean }> }>}
 */
function titleTokens(text, highlight) {
  const start = highlight ? text.indexOf(highlight) : -1;
  const end = start < 0 ? -1 : start + highlight.length;
  // Whitespace inside the name never splits it: the name is one bidi-isolated
  // box, so a Latin name keeps its word order inside a right-to-left title.
  const pieces = [];
  let cursor = 0;
  for (const match of text.matchAll(/\s+/g)) {
    const inside = start >= 0 && match.index > start && match.index < end;
    if (inside) continue;
    pieces.push(text.slice(cursor, match.index), match[0]);
    cursor = match.index + match[0].length;
  }
  pieces.push(text.slice(cursor));
  let offset = 0;
  let word = 0;
  return pieces.filter(Boolean).map((part) => {
    const from = offset;
    offset += part.length;
    if (/^\s+$/.test(part)) return { space: true, index: -1, parts: [{ text: part, lit: false }] };
    const cuts = [from, Math.min(Math.max(start, from), offset), Math.min(Math.max(end, from), offset), offset];
    const parts = [0, 1, 2]
      .map((piece) => ({ text: text.slice(cuts[piece], cuts[piece + 1]), lit: piece === 1 }))
      .filter((piece) => piece.text);
    return { space: false, index: word++, parts };
  });
}

function HeroTitle({ data, fallback, highlight }) {
  const custom = customText(data, 'heroTitle');
  const text = custom?.text ?? fallback;
  const tokens = useMemo(() => titleTokens(text, highlight), [text, highlight]);
  return <h1 id="showcase-title" className="showcase-title" {...(custom && { lang: custom.lang, dir: custom.dir })}>
    {tokens.map((token, position) => (token.space
      ? token.parts[0].text
      : <span key={position} className="hero-word" style={{ '--i': token.index }}>
        {token.parts.map((part, piece) => (part.lit ? <bdi key={piece} className="hero-lit">{part.text}</bdi> : part.text))}
      </span>))}
  </h1>;
}

export default function HeroSection({ data }) {
  const { t } = useAppTranslation('home');
  const magnet = useRef(null);
  useMagnetic(magnet);
  const name = data.institutionName;
  const enrolls = Boolean(data.enrollment?.length);

  const discover = (event) => {
    const next = event.currentTarget.closest('section')?.nextElementSibling;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    next?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  return <section className="showcase-hero" id="showcase-hero" aria-labelledby="showcase-title">
    <Hero3D campusCount={data.campuses?.length ?? 0} />
    <div className="product-container showcase-hero-inner">
      <span className="product-eyebrow showcase-hero-eyebrow"><span />{t('hero.eyebrow')}</span>
      <HeroTitle data={data} highlight={name}
        fallback={name ? t('hero.title', { institution: name }) : t('hero.titleNoName')} />
      <CustomText className="product-lead" data={data} copyKey="heroBody" fallback={t('hero.body')} />
      <div className="product-actions">
        {enrolls && <span className="showcase-magnet" ref={magnet}>
          <EnrollAction data={data} testId="home-primary" className="product-button product-button-glow" />
        </span>}
        <SignInAction testId="home-sign-in"
          className={enrolls ? 'product-button product-button-ghost' : 'product-button product-button-glow'} />
      </div>
      <ul className="product-hero-notes" aria-label={t('hero.notesLabel')}>
        {['notePortal', 'noteLanguages', 'noteSecure'].map((key) => <li key={key}><Check fontSize="small" />{t(`hero.${key}`)}</li>)}
      </ul>
    </div>
    <button type="button" className="showcase-scroll-cue" onClick={discover}>
      <span>{t('hero.discover')}</span><KeyboardArrowDown fontSize="small" aria-hidden="true" />
    </button>
  </section>;
}
