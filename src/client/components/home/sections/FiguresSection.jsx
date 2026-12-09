/**
 * @file FiguresSection.jsx
 * @description Institution-wide figures the ADMIN chose to publish. The server
 * already floors them and withholds any below its threshold; this only formats.
 *
 * Each figure rolls in like an odometer when it enters the view. The roll is
 * CSS only: every digit keeps its real glyph as text (transparent) and a
 * pseudo-element scrolls a column of the locale's own digits over it. The
 * `<dd>` text is therefore always the final, formatted value — for screen
 * readers, copy and paste, and the browser harness alike.
 */
import { useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import Reveal from './Reveal';
import { useSeen } from '../effects';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';
import { SHOWCASE_FIGURES } from '../../../../config/showcaseConstants';

/**
 * One figure. The formatted number is isolated left-to-right (numbers read that
 * way in every script, and each digit is its own box, which a right-to-left
 * paragraph would otherwise reorder); its digits become rolling columns. The
 * surrounding template text ("{value}+") stays plain text in the page direction.
 */
function Odometer({ text, number, digits }) {
  const at = text.indexOf(number);
  const column = digits.join('\n');
  const chars = Array.from(at < 0 ? text : number);
  const order = chars.map((char, index) => chars.slice(0, index + 1).filter((c) => digits.includes(c)).length);
  const rolling = <bdi dir="ltr" className="odo-run">{chars.map((char, index) => {
    const digit = digits.indexOf(char);
    if (digit < 0) return <span key={index} className="odo-sep">{char}</span>;
    return <span key={index} className="odo" data-col={column} style={{ '--d': digit, '--i': order[index] }}>{char}</span>;
  })}</bdi>;
  if (at < 0) return rolling;
  return <>{text.slice(0, at)}{rolling}{text.slice(at + number.length)}</>;
}

export default function FiguresSection({ data }) {
  const { t, i18n } = useAppTranslation('home');
  const list = useRef(null);
  const seen = useSeen(list, 0.4);
  const reduced = useReducedMotion();
  const format = new Intl.NumberFormat(i18n.language);
  const digits = Array.from({ length: 10 }, (_, digit) => format.format(digit));
  const shown = SHOWCASE_FIGURES.filter((key) => data.figures?.[key]);
  if (!shown.length) return null;
  return <Reveal className={`showcase-figures${seen || reduced ? ' is-counted' : ''}`} aria-label={t('figures.label')}>
    <dl className="product-container" ref={list}>
      {shown.map((key) => {
        const { value, approximate } = data.figures[key];
        const number = format.format(value);
        const text = approximate ? t('figures.atLeast', { value: number }) : number;
        return <div key={key}><dt>{t(`figures.${key}`)}</dt><dd><Odometer text={text} number={number} digits={digits} /></dd></div>;
      })}
    </dl>
  </Reveal>;
}
