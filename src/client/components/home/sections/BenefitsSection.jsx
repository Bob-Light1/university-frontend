/**
 * @file BenefitsSection.jsx
 * @description What a family concretely gets. Each claim is a feature the
 * platform delivers today; nothing aspirational (no online payment, no absence
 * alert, no WhatsApp guarantee) — those depend on the campus's configuration.
 */
import { NotificationsActiveOutlined, AlarmOutlined, ReceiptLongOutlined, CalendarMonthOutlined, FolderSharedOutlined, TranslateOutlined } from '@mui/icons-material';
import Reveal from './Reveal';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

const BENEFITS = [
  ['results', NotificationsActiveOutlined],
  ['reminders', AlarmOutlined],
  ['receipts', ReceiptLongOutlined],
  ['timetable', CalendarMonthOutlined],
  ['documents', FolderSharedOutlined],
  ['languages', TranslateOutlined],
];

export default function BenefitsSection() {
  const { t } = useAppTranslation('home');
  return <Reveal className="product-section product-container" id="benefits" aria-labelledby="benefits-title">
    <div className="product-section-heading">
      <div><span className="product-eyebrow">{t('benefits.eyebrow')}</span><h2 id="benefits-title">{t('benefits.title')}</h2></div>
      <p>{t('benefits.body')}</p>
    </div>
    <ul className="product-features">
      {BENEFITS.map((benefit) => {
        const [key, Icon] = benefit;
        return <li className="product-feature" key={key}>
          <span className="product-feature-icon"><Icon /></span>
          <h3>{t(`benefits.${key}.title`)}</h3>
          <p>{t(`benefits.${key}.body`)}</p>
        </li>;
      })}
    </ul>
  </Reveal>;
}
