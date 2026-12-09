/**
 * @file BenefitVisual.jsx
 * @description Coded micro-scenes of the benefit cards. Decorative (aria-hidden):
 * the card's heading and text carry the meaning. Each scene illustrates a
 * feature the platform delivers today — the J-7 / J-3 / due-day reminder
 * cadence, the PDF receipt, the QR-verified document, the ten languages.
 * Labels come from Intl and the `home` catalogue, so they follow the page.
 */
import { NotificationsActiveOutlined, Check } from '@mui/icons-material';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

/** "Hello" in each of the ten interface languages, written in its own script. */
const GREETINGS = Object.freeze([
  ['en', 'Hello'], ['fr', 'Bonjour'], ['es', 'Hola'], ['ar', 'مرحبا'], ['zh-CN', '你好'],
  ['de', 'Hallo'], ['pt', 'Olá'], ['it', 'Ciao'], ['ru', 'Привет'], ['ja', 'こんにちは'],
]);

/** Days before the due date on which a fee reminder is sent (finance module cadence). */
const REMINDER_DAYS = Object.freeze([7, 3, 0]);

/** Timetable cells filled in the mini week (5 days × 3 slots). */
const TIMETABLE_SLOTS = Object.freeze([0, 2, 4, 6, 7, 9, 11, 13, 14]);

/**
 * A 9 × 9 mark evoking the verification QR code of issued documents, as one
 * path (a unit square per filled cell) rather than one element per cell.
 */
const QR_PATH = (() => {
  let d = '';
  const finder = (x, y) => [[0, 0], [6, 0], [0, 6]].some(([fx, fy]) => x >= fx && x < fx + 3 && y >= fy && y < fy + 3);
  for (let y = 0; y < 9; y += 1) {
    for (let x = 0; x < 9; x += 1) {
      if (finder(x, y) || (x * 7 + y * 5 + x * y) % 3 === 0) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return d;
})();

function Results({ t }) {
  return <div className="bv bv-results">
    <div className="bv-sheet">
      {[['math', 0.82], ['language', 0.64], ['science', 0.9]].map(([subject, share], index) => <div className="bv-row" key={subject}>
        <span>{t(`illustration.subjects.${subject}`)}</span>
        <i style={{ '--w': share, '--i': index }} />
      </div>)}
    </div>
    <div className="bv-toast"><NotificationsActiveOutlined fontSize="inherit" /><span>{t('illustration.newResult')}</span></div>
  </div>;
}

function Reminders({ locale }) {
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  return <div className="bv bv-reminders">
    <NotificationsActiveOutlined className="bv-bell" />
    <ol>
      {REMINDER_DAYS.map((days, index) => <li key={days} style={{ '--i': index }}>
        <b /><span>{relative.format(days, 'day')}</span>
      </li>)}
    </ol>
  </div>;
}

function Receipts() {
  return <div className="bv bv-receipt">
    <span className="bv-slot" />
    <div className="bv-paper"><i /><i /><i /><i className="is-total" /><span className="bv-stamp"><Check fontSize="inherit" /></span></div>
  </div>;
}

function Timetable() {
  return <div className="bv bv-timetable">
    {Array.from({ length: 15 }, (_, cell) => <span key={cell} className={TIMETABLE_SLOTS.includes(cell) ? 'is-on' : undefined} style={{ '--i': cell }} />)}
  </div>;
}

function Documents() {
  return <div className="bv bv-documents">
    <span className="bv-doc" />
    <span className="bv-doc" />
    <span className="bv-doc is-front">
      <i /><i /><i />
      <svg viewBox="0 0 9 9" className="bv-qr"><path d={QR_PATH} /></svg>
    </span>
  </div>;
}

function Languages() {
  return <div className="bv bv-languages">
    <div className="bv-ticker">
      {[...GREETINGS, GREETINGS[0]].map(([lang, word], index) => <span key={index} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>{word}</span>)}
    </div>
  </div>;
}

const SCENES = { results: Results, reminders: Reminders, receipts: Receipts, timetable: Timetable, documents: Documents, languages: Languages };

export default function BenefitVisual({ benefit }) {
  const { t, i18n } = useAppTranslation('home');
  const Scene = SCENES[benefit];
  return <div className="bento-visual" aria-hidden="true"><Scene t={t} locale={i18n.language} /></div>;
}
