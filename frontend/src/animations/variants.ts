/**
 * Shared Framer Motion variants and easings.
 *
 * The house style is restrained: short durations, small travel distances, one
 * standard easing curve. Motion is used to explain where things came from —
 * never for spectacle.
 */
import type { Transition, Variants } from 'framer-motion';

/** cubic-bezier(0.22, 1, 0.36, 1) — decelerating, no overshoot. */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.4, 0, 0.2, 1] as const;

export const DURATION = {
  instant: 0.12,
  fast: 0.18,
  base: 0.28,
  slow: 0.42,
} as const;

export const springSoft: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.7,
};

/* ----------------------------- page level ------------------------------- */

export const pageTransition: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: DURATION.fast, ease: EASE },
  },
};

/* --------------------------- lists and grids ---------------------------- */

/**
 * Parent of a card grid. `staggerChildren` is deliberately small — with 8+
 * cards anything larger reads as a slow cascade.
 */
export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.045, delayChildren: 0.04 },
  },
};

export const staggerItem: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE },
  },
};

export const fadeIn: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DURATION.base, ease: EASE } },
  exit: { opacity: 0, transition: { duration: DURATION.fast } },
};

export const slideUp: Variants = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE },
  },
  exit: { opacity: 0, y: 8, transition: { duration: DURATION.fast } },
};

/* ------------------------------- overlays -------------------------------- */

export const backdrop: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DURATION.fast } },
  exit: { opacity: 0, transition: { duration: DURATION.fast } },
};

export const modalPanel: Variants = {
  initial: { opacity: 0, scale: 0.97, y: 12 },
  animate: { opacity: 1, scale: 1, y: 0, transition: springSnappy },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 8,
    transition: { duration: DURATION.fast, ease: EASE },
  },
};

export const drawerLeft: Variants = {
  initial: { x: '-100%' },
  animate: { x: 0, transition: springSoft },
  exit: { x: '-100%', transition: { duration: DURATION.base, ease: EASE } },
};

export const dropdown: Variants = {
  initial: { opacity: 0, scale: 0.96, y: -6 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: DURATION.fast, ease: EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: -4,
    transition: { duration: DURATION.instant },
  },
};

export const toastItem: Variants = {
  initial: { opacity: 0, y: 16, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: springSnappy },
  exit: {
    opacity: 0,
    x: 24,
    scale: 0.96,
    transition: { duration: DURATION.fast, ease: EASE },
  },
};

/* -------------------------------- chat ---------------------------------- */

export const chatMessage: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: DURATION.base, ease: EASE },
  },
};

/* ------------------------------ interactions ----------------------------- */

/** Applied to cards that navigate somewhere. */
export const hoverLift = {
  y: -4,
  transition: { duration: DURATION.fast, ease: EASE },
} as const;

export const tapScale = { scale: 0.985 } as const;
