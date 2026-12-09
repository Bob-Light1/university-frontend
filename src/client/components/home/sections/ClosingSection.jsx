/**
 * @file ClosingSection.jsx
 * @description Final call to action — enrollment when a campus takes
 * applications, sign-in otherwise. An aurora band echoing the hero: the same
 * constellation, a slow light that moves only while the band is on screen.
 */
import { useRef } from 'react';
import { useInView } from 'framer-motion';
import Reveal from './Reveal';
import CustomText from './CustomText';
import EnrollAction from './EnrollAction';
import SignInAction from './SignInAction';
import ConstellationPoster from '../hero3d/ConstellationPoster';
import { useMagnetic } from '../effects';
import { useAppTranslation } from '../../../../hooks/useAppTranslation';

export default function ClosingSection({ data }) {
  const { t } = useAppTranslation('home');
  const band = useRef(null);
  const magnet = useRef(null);
  const live = useInView(band, { amount: 0 });
  useMagnetic(magnet);
  const enrolls = Boolean(data.enrollment?.length);
  return <Reveal className={live ? 'product-container product-closing is-live' : 'product-container product-closing'} aria-labelledby="closing-title">
    <div className="product-closing-aurora" ref={band} aria-hidden="true" />
    <ConstellationPoster className="product-closing-art" campusCount={data.campuses?.length ?? 0} />
    <div className="product-closing-copy">
      <CustomText as="h2" id="closing-title" data={data} copyKey="closingTitle" fallback={t(enrolls ? 'closing.enrollTitle' : 'closing.title')} />
      <CustomText data={data} copyKey="closingBody" fallback={t(enrolls ? 'closing.enrollBody' : 'closing.body')} />
    </div>
    <span className="showcase-magnet" ref={magnet}>
      {enrolls ? <EnrollAction data={data} className="product-button product-button-glow" /> : <SignInAction className="product-button product-button-glow" />}
    </span>
  </Reveal>;
}
