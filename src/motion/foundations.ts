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
 * Calibrated for El Roble: poised deceleration, human photography scale,
 * unhurried editorial cadence, and lighter motion budgets on compact screens.
 */

export const MOTION_DURATION = {
  micro: 0.22,
  state: 0.36,
  reveal: 0.72,
  editorial: 0.92,
  contemplative: 1.08,
  photo: 0.98,
  photoManual: 0.58,
  photoAuto: 0.88,
  cinema: 1.35,
  theme: 0.65,
} as const;

export const MOTION_EASE = {
  editorial: 'power3.out',
  silk: 'expo.out',
  flow: 'power2.inOut',
  breath: 'sine.inOut',
} as const;

export const MOTION_STAGGER = {
  tight: 0.055,
  editorial: 0.08,
  measured: 0.115,
  pause: 0.16,
} as const;

export const MOTION_DISTANCE = {
  sm: 14,
  md: 24,
  lg: 34,
  compactRatio: 0.68,
} as const;

export const MOTION_SCALE = {
  photoReveal: 1.055,
  photoCrossfade: 1.042,
  photoParallax: 1.08,
  cardSubtle: 0.985,
} as const;

export const MOTION_TRIGGER = {
  reveal: 'top 86%',
  late: 'top 82%',
  early: 'top 92%',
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
  /** Scales durations subtly tighter on small viewports to respect touch pacing. */
  duration(base: number): number;
  /** Scales translation distances down on compact screens. */
  distance(base: number): number;
  /** Scales photographic settle magnification conservatively on compact viewports. */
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
  const timeScale = compact ? 0.84 : 1;
  const distScale = compact ? MOTION_DISTANCE.compactRatio : 1;

  return {
    compact,
    desktop,
    wide,
    tablet,
    finePointer,
    isSettled: tracker.isSettled,
    markSettled: tracker.markSettled,
    duration: (base: number) => Number((base * timeScale).toFixed(3)),
    distance: (base: number) => Math.round(base * distScale),
    photoScale: (base: number = MOTION_SCALE.photoReveal) =>
      compact ? 1 + (base - 1) * 0.65 : base,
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
