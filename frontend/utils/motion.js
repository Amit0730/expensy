"use client";

/**
 * Expensy Unified Motion Engine & Design Tokens
 * Apple-quality, lightweight, interruptible, GPU-accelerated motion curves.
 */

// ── 1. Duration Constants ───────────────────────────────────────────────────
export const DURATION = {
  FAST: 0.15,       // 150ms - micro-taps, chips, icon states, toggles
  STANDARD: 0.28,   // 280ms - modals, cards, tabs, dropdowns
  EMPHASIS: 0.45,   // 450ms - celebrations, count-ups, unlock flows
};

// ── 2. Easing Curves (Cubic Bezier) ──────────────────────────────────────────
export const EASING = {
  // Apple standard smooth deceleration
  STANDARD: [0.2, 0.8, 0.2, 1],
  // Snappy responsive entrance
  DECELERATE: [0, 0, 0.2, 1],
  // Smooth exit
  ACCELERATE: [0.4, 0, 1, 1],
  // Expressive natural bounce
  SPRING_BOUNCE: [0.175, 0.885, 0.32, 1.275],
};

// ── 3. Framer Motion Spring Configurations ──────────────────────────────────
export const SPRING = {
  // Ultra snappy for buttons, bottom nav pills, and interactive chips
  SNAPPY: {
    type: "spring",
    stiffness: 450,
    damping: 30,
    mass: 0.8,
  },
  // Smooth for page transitions, sheets, and modal cards
  SMOOTH: {
    type: "spring",
    stiffness: 300,
    damping: 26,
    mass: 1,
  },
  // Gentle for celebratory badges and liquid wave settling
  GENTLE: {
    type: "spring",
    stiffness: 180,
    damping: 22,
    mass: 1,
  },
};

// ── 4. Reduced Motion & Accessibility Utility ────────────────────────────────
export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ── 5. Standard Transition Presets ──────────────────────────────────────────
export const TRANSITIONS = {
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: DURATION.FAST, ease: EASING.STANDARD }
  },
  slideUp: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -12 },
    transition: { duration: DURATION.STANDARD, ease: EASING.STANDARD }
  },
  scalePop: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
    transition: SPRING.SNAPPY
  },
  navPill: {
    type: "spring",
    stiffness: 500,
    damping: 35,
    mass: 0.6
  }
};
