/**
 * @file Reveal.jsx
 * @description Section wrapper with a one-time entrance that never hides
 * focusable content from keyboard users and respects reduced motion.
 */
import { motion as Motion, useReducedMotion } from 'framer-motion';

export default function Reveal({ children, ...props }) {
  const reduced = useReducedMotion();
  return <Motion.section {...props}
    initial={false}
    whileInView={reduced ? undefined : { y: [20, 0], opacity: [0.4, 1] }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
    {children}
  </Motion.section>;
}
