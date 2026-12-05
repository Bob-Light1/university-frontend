/**
 * @file RoleIllustration.jsx
 * @description Coded miniatures of each role's real screens. Drawn by the page
 * rather than captured, so they follow the visitor's language, direction and
 * theme; every value is an example and the figure says so once.
 *
 * Month and time labels come from Intl for the page language — real axes,
 * not "1 to 7".
 */
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

/** The last `count` month labels, oldest first. */
function recentMonths(locale, count) {
  const format = new Intl.DateTimeFormat(locale, { month: 'short' });
  const now = new Date();
  return Array.from({ length: count }, (_, index) => format.format(new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1)));
}

const time = (locale, hours, minutes = 0) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' })
  .format(new Date(2000, 0, 1, hours, minutes));

function ParentScreen({ t, locale }) {
  const grade = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const months = recentMonths(locale, 4);
  const averages = [12.4, 13.1, 13.8, 14.6];
  return <>
    <h4>{t('illustration.latestResults')}</h4>
    <ul className="showcase-ill-rows">
      {[['math', 15], ['language', 13.5], ['science', 16]].map(([subject, score]) => <li key={subject}>
        <span>{t(`illustration.subjects.${subject}`)}</span><strong>{t('illustration.grade', { score: grade.format(score) })}</strong>
      </li>)}
    </ul>
    <div className="showcase-ill-bars" role="presentation">
      {averages.map((value, index) => <div key={months[index]}><span style={{ blockSize: `${(value - 10) * 16}%` }} /><small>{months[index]}</small></div>)}
    </div>
    <p className="showcase-ill-pill">{t('illustration.newAnnouncement')}</p>
  </>;
}

function StudentScreen({ t, locale }) {
  return <>
    <h4>{t('illustration.today')}</h4>
    <ul className="showcase-ill-rows showcase-ill-timetable">
      {[[8, 0, 10, 0, 'math'], [10, 15, 12, 15, 'language'], [14, 0, 16, 0, 'science']].map(([h1, m1, h2, m2, subject]) => <li key={subject}>
        <span>{time(locale, h1, m1)} – {time(locale, h2, m2)}</span><strong>{t(`illustration.subjects.${subject}`)}</strong>
      </li>)}
    </ul>
    <p className="showcase-ill-pill">{t('illustration.newResult')}</p>
  </>;
}

function TeacherScreen({ t }) {
  return <>
    <h4>{t('illustration.attendance')}</h4>
    <ul className="showcase-ill-rows">
      {[1, 2, 3, 4].map((n) => <li key={n}>
        <span>{t('illustration.student', { n })}</span>
        <strong className={n === 3 ? 'is-absent' : 'is-present'}>{t(n === 3 ? 'illustration.absent' : 'illustration.present')}</strong>
      </li>)}
    </ul>
    <p className="showcase-ill-pill">{t('illustration.gradesEntered', { done: 28, total: 32 })}</p>
  </>;
}

function PartnerScreen({ t, locale }) {
  const count = new Intl.NumberFormat(locale);
  const stages = [['new', 12], ['contacted', 8], ['enrolled', 5]];
  return <>
    <h4>{t('illustration.applications')}</h4>
    <ul className="showcase-ill-rows">
      {stages.map(([stage, value]) => <li key={stage}>
        <span>{t(`illustration.stages.${stage}`)}</span><strong>{count.format(value)}</strong>
        <i style={{ inlineSize: `${(value / 12) * 100}%` }} aria-hidden="true" />
      </li>)}
    </ul>
    <p className="showcase-ill-pill">{t('illustration.referralLink')}</p>
  </>;
}

const SCREENS = { parent: ParentScreen, student: StudentScreen, teacher: TeacherScreen, partner: PartnerScreen };

export default function RoleIllustration({ role }) {
  const { t, i18n } = useAppTranslation('home');
  const Screen = SCREENS[role];
  return <figure className="showcase-illustration">
    <div className="showcase-ill-chrome" aria-hidden="true"><span /><span /><span /></div>
    <div className="showcase-ill-body" aria-hidden="true"><Screen t={t} locale={i18n.language} /></div>
    <figcaption>{t('illustration.example')}</figcaption>
  </figure>;
}
