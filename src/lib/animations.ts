import { Variants } from 'framer-motion';

// Hero entrance staggered reveal
export const heroContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

export const heroChildVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.215, 0.61, 0.355, 1], // easeOutCubic
    },
  },
};

// Section Reveal Variants
export const sectionFadeIn: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

export const staggerListVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export const cardHoverVariant = {
  rest: { y: 0, shadow: '0 4px 12px -2px rgba(15, 23, 42, 0.02)' },
  hover: {
    y: -4,
    shadow: '0 20px 30px -5px rgba(15, 23, 42, 0.08)',
    transition: { duration: 0.25, ease: 'easeOut' },
  },
};

// Network Visualization Animated Pulse
export const nodePulseVariant: Variants = {
  initial: { scale: 1, opacity: 0.7 },
  animate: {
    scale: [1, 1.3, 1],
    opacity: [0.7, 0.2, 0.7],
    transition: {
      duration: 3,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

export const pathPulseVariant: Variants = {
  initial: { strokeDashoffset: 100 },
  animate: {
    strokeDashoffset: [100, 0],
    transition: {
      duration: 2.5,
      repeat: Infinity,
      ease: 'linear',
    },
  },
};
