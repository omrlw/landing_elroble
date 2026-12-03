import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  isAboveViewport,
  type MotionProfile,
} from '../foundations';
import { revealGroup, revealLines } from '../primitives';

/**
 * Testimonios — Lower narrative intensity, prioritizing warmth and effortless reading.
 */
export function setupTestimonialsMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#testimonios');
  if (!section) return;

  const opening = section.querySelector<HTMLElement>('.review-opening');
  const title = section.querySelector<HTMLElement>('#testimonials-heading');
  const intro = opening?.querySelector<HTMLElement>('p');
  const track = section.querySelector<HTMLElement>('#review-track');
  const controls = section.querySelector<HTMLElement>('.review-controls');

  const shiftSm = profile.distance(MOTION_DISTANCE.sm);

  // 1. Calm editorial heading
  revealLines(title, {
    tracker: profile,
    simple: profile.compact,
    trigger: opening ?? section,
    start: MOTION_TRIGGER.reveal,
    duration: profile.duration(0.86),
    stagger: MOTION_STAGGER.editorial,
  });

  if (intro && intro.getClientRects().length > 0) {
    revealGroup(intro, {
      tracker: profile,
      trigger: opening ?? section,
      start: MOTION_TRIGGER.reveal,
      y: shiftSm,
      delay: 0.14,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }

  // 2. Reveal only the cards initially inside the horizontal track viewport so offscreen
  // cards remain immediately legible when the visitor swipes or scrolls horizontally.
  if (track && !isAboveViewport(track)) {
    const cards = [...track.querySelectorAll<HTMLElement>('.review-card')];
    const viewportEdge = track.scrollLeft + track.clientWidth + 32;
    const initialCards = cards.filter((card) => card.offsetLeft < viewportEdge).slice(0, 6);
    const targets = initialCards.length ? initialCards : cards.slice(0, 3);

    revealGroup(targets, {
      tracker: profile,
      trigger: track,
      start: MOTION_TRIGGER.reveal,
      y: shiftSm,
      stagger: MOTION_STAGGER.tight,
      duration: profile.duration(0.72),
    });
  }

  // 3. Controls & subtle hint
  revealGroup(controls, {
    tracker: profile,
    trigger: controls ?? section,
    start: MOTION_TRIGGER.early,
    y: 8,
    duration: profile.duration(0.56),
  });
}
