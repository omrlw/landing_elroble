import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  type MotionProfile,
} from '../foundations';
import { revealGroup, revealLines, subtleParallax } from '../primitives';

export function setupTestimonialsMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#testimonios');
  if (!section) return;

  const opening = section.querySelector<HTMLElement>('.review-opening') ?? section;
  const title = section.querySelector<HTMLElement>('#testimonials-heading');
  const intro = section.querySelector<HTMLElement>('.review-intro');
  const sprig = section.querySelector<HTMLElement>('.review-sprig');
  const viewport = section.querySelector<HTMLElement>('[data-review-viewport]');
  const bar = section.querySelector<HTMLElement>('.review-bar');
  const shift = profile.distance(MOTION_DISTANCE.md);

  revealLines(title, {
    tracker: profile,
    simple: profile.compact,
    trigger: opening,
    duration: profile.duration(MOTION_DURATION.editorial),
  });

  if (intro?.getClientRects().length) {
    revealGroup(intro, {
      tracker: profile,
      trigger: opening,
      y: shift,
      delay: MOTION_STAGGER.pause,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }

  if (viewport) {
    const visibleCards = [...viewport.querySelectorAll<HTMLElement>('[data-review-set="primary"] .review-card')]
      .filter((card) => card.offsetLeft < viewport.clientWidth);
    revealGroup(visibleCards, {
      tracker: profile,
      trigger: viewport,
      y: profile.distance(MOTION_DISTANCE.lg),
      scale: profile.lightweight ? 1 : .98,
      ease: MOTION_EASE.silk,
      duration: profile.duration(MOTION_DURATION.editorial),
    });
  }

  revealGroup(bar, {
    tracker: profile,
    start: MOTION_TRIGGER.early,
    y: shift,
    duration: profile.duration(MOTION_DURATION.reveal),
  });

  if (profile.desktop && !profile.lightweight && sprig?.getClientRects().length) {
    subtleParallax(sprig, {
      trigger: section,
      scrub: .75,
      from: { y: shift },
      to: { y: -shift },
    });
  }
}
