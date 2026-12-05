import gsap from 'gsap';
import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SCALE,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  isAboveViewport,
  type MotionProfile,
} from '../foundations';
import { batchReveal, revealGroup, revealLines, revealPhoto, subtleParallax } from '../primitives';

/**
 * Enfoque y Autonomía — Intentional change of tempo.
 * Unhurried, contemplative rhythm centered on human dignity and portraiture.
 */
export function setupApproachMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#enfoque');
  if (!section) return;

  const heading = section.querySelector<HTMLElement>('.approach-heading');
  const sprig = section.querySelector<HTMLElement>('.approach-sprig');
  const title = section.querySelector<HTMLElement>('#approach-title');
  const intros = [
    ...section.querySelectorAll<HTMLElement>('.approach-intro-desktop, .approach-intro-compact'),
  ].filter((el) => el.getClientRects().length > 0);
  const layout = section.querySelector<HTMLElement>('.approach-layout');
  const portrait = section.querySelector<HTMLElement>('.approach-portrait');
  const portraitImg = portrait?.querySelector<HTMLImageElement>('img');
  const principles = [...section.querySelectorAll<HTMLElement>('.approach-principle')];
  const detail = section.querySelector<HTMLElement>('.approach-detail');
  const note = section.querySelector<HTMLElement>('.approach-note');
  const noteSymbol = note?.querySelector<HTMLElement>('.approach-note-symbol');
  const noteLines = note
    ? [...note.querySelectorAll<HTMLElement>('p')].filter((el) => el.getClientRects().length > 0)
    : [];

  const shiftMd = profile.distance(MOTION_DISTANCE.md);
  const shiftSm = profile.distance(MOTION_DISTANCE.sm);
  const enablePortraitParallax = profile.wide && !profile.lightweight;

  // 1. Slow, breathing editorial header
  if (
    sprig &&
    sprig.getClientRects().length > 0 &&
    !profile.isSettled(sprig) &&
    !isAboveViewport(heading ?? section)
  ) {
    // gsap.from preserves computed CSS opacity (0.47), scale (-1 1), and rotate (-14deg).
    gsap.from(sprig, {
      opacity: 0,
      y: shiftSm,
      duration: profile.duration(MOTION_DURATION.contemplative),
      ease: MOTION_EASE.editorial,
      clearProps: 'transform,opacity',
      onComplete() {
        profile.markSettled(sprig);
      },
      scrollTrigger: {
        trigger: heading ?? section,
        start: MOTION_TRIGGER.reveal,
        once: true,
        fastScrollEnd: true,
      },
    });
  }

  revealLines(title, {
    tracker: profile,
    simple: profile.compact,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    duration: profile.duration(MOTION_DURATION.contemplative),
    stagger: MOTION_STAGGER.measured,
    ease: MOTION_EASE.silk,
  });

  revealGroup(intros, {
    tracker: profile,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    y: shiftSm,
    delay: 0.18,
    duration: profile.duration(0.88),
  });

  // 2. Central arched portrait — serene presence; on wide desktop, image owns scrubbed parallax
  if (portrait) {
    revealPhoto(portrait, {
      tracker: profile,
      trigger: layout ?? portrait,
      start: MOTION_TRIGGER.late,
      y: shiftMd,
      scaleImg: !enablePortraitParallax,
      photoScale: profile.photoScale(1.036),
      duration: profile.duration(MOTION_DURATION.contemplative),
      ease: MOTION_EASE.editorial,
    });

    if (enablePortraitParallax && portraitImg) {
      subtleParallax(portraitImg, {
        trigger: portrait,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.75,
        from: { yPercent: -2.5, scale: MOTION_SCALE.photoParallax },
        to: { yPercent: 2.5, scale: MOTION_SCALE.photoParallax },
      });
    }
  }

  // 3. Three dignity principles arriving at a measured, human cadence
  if (profile.compact) {
    batchReveal(principles, { tracker: profile, y: shiftMd, duration: profile.duration(0.88) });
  } else if (principles.length) {
    revealGroup(principles, {
      tracker: profile,
      trigger: layout ?? principles[0],
      start: MOTION_TRIGGER.late,
      y: shiftMd,
      stagger: MOTION_STAGGER.measured,
      delay: profile.wide ? 0.12 : 0.05,
      duration: profile.duration(0.88),
    });
  }

  // 4. Supporting accompaniment photograph on wide desktop
  if (detail && detail.getClientRects().length > 0) {
    revealPhoto(detail, {
      tracker: profile,
      trigger: detail,
      start: MOTION_TRIGGER.reveal,
      y: shiftMd,
      photoScale: profile.photoScale(1.036),
      duration: profile.duration(0.96),
    });
  }

  // 5. Closing manifesto pause — "Seguir eligiendo. Seguir participando. Seguir siendo uno mismo."
  if (note && !profile.isSettled(note) && !isAboveViewport(note)) {
    const tl = gsap.timeline({
      onComplete() {
        profile.markSettled(note);
      },
      scrollTrigger: {
        trigger: note,
        start: MOTION_TRIGGER.reveal,
        once: true,
        fastScrollEnd: true,
      },
    });

    if (noteSymbol && noteSymbol.getClientRects().length > 0) {
      tl.from(
        noteSymbol,
        {
          scale: 0.9,
          opacity: 0,
          duration: profile.duration(0.76),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0,
      );
    }

    if (noteLines.length) {
      tl.from(
        noteLines,
        {
          y: shiftSm,
          opacity: 0,
          duration: profile.duration(0.94),
          stagger: MOTION_STAGGER.pause,
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        noteSymbol && noteSymbol.getClientRects().length > 0 ? 0.1 : 0,
      );
    }
  }
}
