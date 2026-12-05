import {
  allowMotionQuery,
  desktopQuery,
  finePointerQuery,
  phoneLayoutQuery,
  reducedMotionQuery,
  storyDesktopQuery,
  storyPhoneQuery,
  tabletQuery,
  wideQuery,
} from '../scripts/media';

/**
 * Organic Editorial Motion — Foundations
 *
 * Tuned for silky, gentle editorial presence: restrained vertical travel,
 * velvety deceleration curves, subtle photography breathing on desktop, and
 * ultra-lightweight compositor-only motion budgets on mobile touch devices.
 */

export const MOTION_DURATION = {
  micro: 0.24,
  state: 0.38,
  reveal: 0.78,
  editorial: 0.94,
  contemplative: 1.12,
  photo: 1.04,
  photoManual: 0.62,
  photoAuto: 0.96,
  cinema: 1.45,
  theme: 0.65,
} as const;

export const MOTION_EASE = {
  editorial: 'power2.out',
  silk: 'power3.out',
  flow: 'sine.inOut',
  breath: 'sine.inOut',
} as const;

export const MOTION_STAGGER = {
  tight: 0.05,
  editorial: 0.075,
  measured: 0.11,
  pause: 0.15,
} as const;

export const MOTION_DISTANCE = {
  sm: 10,
  md: 16,
  lg: 24,
  compactRatio: 0.75,
} as const;

export const MOTION_SCALE = {
  photoReveal: 1.036,
  photoCrossfade: 1.028,
  photoParallax: 1.06,
  cardSubtle: 1,
} as const;

export const MOTION_TRIGGER = {
  reveal: 'top 90%',
  late: 'top 86%',
  early: 'top 94%',
} as const;

export const MOTION_MEDIA = {
  allowMotion: allowMotionQuery,
  reducedMotion: reducedMotionQuery,
  phone: phoneLayoutQuery,
  tablet: tabletQuery,
  desktop: desktopQuery,
  wide: wideQuery,
  finePointer: finePointerQuery,
  storyDesktop: storyDesktopQuery,
  storyPhone: storyPhoneQuery,
} as const;

export interface SettlementTracker {
  isSettled(element: Element | null | undefined): boolean;
  markSettled(...elements: Array<Element | null | undefined>): void;
}

export interface MotionProfile extends SettlementTracker {
  compact: boolean;
  desktop: boolean;
  wide: boolean;
  tablet: boolean;
  finePointer: boolean;
  /** True on phones or coarse touch devices — avoids GPU-heavy mid-scroll scales & SVG repaints. */
  lightweight: boolean;
  /** Scales durations subtly tighter on compact touch viewports. */
  duration(base: number): number;
  /** Scales translation distances gently down on compact screens. */
  distance(base: number): number;
  /** Returns subtle photographic settle scale on desktop/fine-pointer, or 1 on lightweight devices. */
  photoScale(base?: number): number;
}

const noopTracker: SettlementTracker = {
  isSettled: () => false,
  markSettled: () => {},
};

export function createMotionProfile(
  conditions: gsap.Conditions | undefined,
  tracker: SettlementTracker = noopTracker,
): MotionProfile {
  const compact = Boolean(conditions?.phone);
  const desktop = Boolean(conditions?.desktop);
  const wide = Boolean(conditions?.wide);
  const tablet = Boolean(conditions?.tablet);
  const finePointer = Boolean(conditions?.finePointer);
  const lightweight = compact || !finePointer;
  const timeScale = compact ? 0.94 : 1;
  const distScale = compact ? MOTION_DISTANCE.compactRatio : 1;

  return {
    compact,
    desktop,
    wide,
    tablet,
    finePointer,
    lightweight,
    isSettled: tracker.isSettled,
    markSettled: tracker.markSettled,
    duration: (base: number) => Number((base * timeScale).toFixed(3)),
    distance: (base: number) => Math.round(base * distScale),
    photoScale: (base: number = MOTION_SCALE.photoReveal) =>
      lightweight ? 1 : base,
  };
}

/**
 * Returns the live CSS `scroll-padding-top` (synced with the compact sticky header)
 * as a pixel number for ScrollTrigger alignment.
 */
export function getHeaderOffset(): number {
  return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
}

/**
 * Checks whether an element sits strictly above the current viewport so mid-page
 * reloads never animate offscreen content above the reader's position.
 */
export function isAboveViewport(element: Element): boolean {
  return element.getBoundingClientRect().bottom < -8;
}
