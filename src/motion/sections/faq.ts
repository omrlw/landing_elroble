import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  type MotionProfile,
} from '../foundations';
import { batchReveal, revealGroup, revealLines } from '../primitives';

/**
 * Preguntas Frecuentes — Clarity, trust, and functional responsiveness.
 */
export function setupFaqMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#preguntas');
  if (!section) return;

  const heading = section.querySelector<HTMLElement>('.faq-heading');
  const title = section.querySelector<HTMLElement>('#faq-heading');
  const headingExtras = [
    section.querySelector<HTMLElement>('.faq-sprig'),
    section.querySelector<HTMLElement>('.faq-heading p'),
  ].filter((el): el is HTMLElement => Boolean(el && el.getClientRects().length > 0));
  const items = [...section.querySelectorAll<HTMLDetailsElement>('details')];
  const closeContent = section.querySelector<HTMLElement>('.faq-close-content');
  const closeItems = closeContent
    ? [...closeContent.children].filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el.getClientRects().length > 0,
      )
    : [];

  const shiftSm = profile.distance(MOTION_DISTANCE.sm);

  // 1. Heading & botanical sprig
  revealLines(title, {
    tracker: profile,
    simple: profile.compact,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    duration: profile.duration(0.86),
    stagger: MOTION_STAGGER.editorial,
  });

  revealGroup(headingExtras, {
    tracker: profile,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    y: shiftSm,
    delay: 0.12,
    stagger: MOTION_STAGGER.tight,
    duration: profile.duration(0.72),
  });

  // Let each row enter as it approaches the viewport, including the lower rows on phones.
  batchReveal(items, {
    tracker: profile,
    start: MOTION_TRIGGER.reveal,
    interval: 0.06,
    batchMax: 2,
    y: shiftSm,
    duration: profile.duration(0.64),
    stagger: 0.045,
  });

  // 3. Closing prompt & CTA
  if (closeContent && closeItems.length) {
    revealGroup(closeItems, {
      tracker: profile,
      trigger: closeContent,
      start: MOTION_TRIGGER.early,
      y: shiftSm,
      stagger: MOTION_STAGGER.tight,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }
}
