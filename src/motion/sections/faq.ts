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
  const questions = section.querySelector<HTMLElement>('.questions');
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

  // 2. Single lightweight reveal on phones (avoids 8 separate scroll triggers during flicks);
  // crisp 2-column row batching on tablet/desktop.
  if (profile.compact) {
    revealGroup(questions, {
      tracker: profile,
      trigger: questions ?? section,
      start: MOTION_TRIGGER.reveal,
      y: shiftSm,
      duration: profile.duration(0.68),
    });
  } else if (items.length) {
    batchReveal(items, {
      tracker: profile,
      start: MOTION_TRIGGER.reveal,
      interval: 0.06,
      batchMax: 2,
      y: shiftSm,
      duration: profile.duration(0.64),
      stagger: 0.045,
    });
  }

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
