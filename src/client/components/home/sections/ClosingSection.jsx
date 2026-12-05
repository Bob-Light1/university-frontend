/**
 * @file ClosingSection.jsx
 * @description Final call to action — enrollment when a campus takes
 * applications, sign-in otherwise.
 */
import Reveal from './Reveal';
import CustomText from './CustomText';
import EnrollAction from './EnrollAction';
import SignInAction from './SignInAction';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function ClosingSection({ data }) {
  const { t } = useAppTranslation('home');
  const enrolls = Boolean(data.enrollment?.length);
  return <Reveal className="product-container product-closing" aria-labelledby="closing-title">
    <div>
      <CustomText as="h2" id="closing-title" data={data} copyKey="closingTitle" fallback={t(enrolls ? 'closing.enrollTitle' : 'closing.title')} />
      <CustomText data={data} copyKey="closingBody" fallback={t(enrolls ? 'closing.enrollBody' : 'closing.body')} />
    </div>
    {enrolls ? <EnrollAction data={data} /> : <SignInAction className="product-button" />}
  </Reveal>;
}
