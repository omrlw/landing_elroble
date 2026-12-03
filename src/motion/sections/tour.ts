import gsap from 'gsap';
import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  isAboveViewport,
  type MotionProfile,
} from '../foundations';
import { revealGroup, revealLines, revealPhoto, subtleParallax } from '../primitives';

export function setupTourMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#recorrido');
  if (!section) return;

  const heading = section.querySelector<HTMLElement>('.tour-heading');
  const title = section.querySelector<HTMLElement>('#tour-title');
  const headingExtras = [
    ...section.querySelectorAll<HTMLElement>(
      '.tour-heading-copy > :not(h2), .tour-heading > .botanical',
    ),
  ].filter((el) => el.getClientRects().length > 0);
  const invitation = section.querySelector<HTMLElement>('.tour-invitation');
  const invitationItems = invitation
    ? [...invitation.children].filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el.getClientRects().length > 0,
      )
    : [];

  const shiftMd = profile.distance(MOTION_DISTANCE.md);
  const shiftSm = profile.distance(MOTION_DISTANCE.sm);
  const enableRampParallax = profile.wide && !profile.lightweight;
  const photoScale = profile.photoScale(1.036);

  // 1. Editorial header
  revealLines(title, {
    tracker: profile,
    simple: profile.compact,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    duration: profile.duration(MOTION_DURATION.editorial),
    stagger: MOTION_STAGGER.editorial,
  });

  revealGroup(headingExtras, {
    tracker: profile,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    y: shiftSm,
    delay: 0.12,
    stagger: MOTION_STAGGER.editorial,
    duration: profile.duration(MOTION_DURATION.reveal),
  });

  // 2. Architectural photography layout (tablet & desktop >= 48rem).
  // On mobile (< 48rem), leave `.tour-gallery` stationary so its `filter: drop-shadow`
  // and `backdrop-filter` captions never force an expensive mobile offscreen render layer.
  if (profile.tablet) {
    const entranceRow = section.querySelector<HTMLElement>('.tour-entrance');
    const entrancePhoto = section.querySelector<HTMLElement>('.tour-photo--entrance');
    const rampPhoto = section.querySelector<HTMLElement>('.tour-photo--ramp');
    const activitiesPhoto = section.querySelector<HTMLElement>('.tour-photo--activities');
    const detailsPhoto = section.querySelector<HTMLElement>('.tour-photo--details');

    // Row 1: Garden entrance & access ramp counterpoint
    if (entranceRow && !profile.isSettled(entranceRow) && !isAboveViewport(entranceRow)) {
      const tl = gsap.timeline({
        onComplete() {
          profile.markSettled(entranceRow);
        },
        scrollTrigger: {
          trigger: entranceRow,
          start: MOTION_TRIGGER.reveal,
          once: true,
          fastScrollEnd: true,
        },
      });

      if (entrancePhoto) {
        const img = photoScale > 1.001 ? entrancePhoto.querySelector<HTMLImageElement>('img') : null;
        const tag = entrancePhoto.querySelector<HTMLElement>('.tour-tag');
        tl.from(
          entrancePhoto,
          {
            y: shiftMd,
            opacity: 0,
            duration: profile.duration(0.88),
            ease: MOTION_EASE.editorial,
            clearProps: 'transform,opacity',
          },
          0,
        );
        if (img) {
          tl.from(
            img,
            {
              scale: photoScale,
              duration: profile.duration(1.18),
              ease: MOTION_EASE.silk,
              clearProps: 'transform',
            },
            0,
          );
        }
        if (tag) {
          tl.from(
            tag,
            {
              y: 8,
              opacity: 0,
              duration: profile.duration(0.6),
              ease: MOTION_EASE.editorial,
              clearProps: 'transform,opacity',
            },
            0.2,
          );
        }
      }

      if (rampPhoto) {
        const img = photoScale > 1.001 ? rampPhoto.querySelector<HTMLImageElement>('img') : null;
        const tag = rampPhoto.querySelector<HTMLElement>('.tour-tag');
        tl.from(
          rampPhoto,
          {
            opacity: 0,
            ...(enableRampParallax ? {} : { y: shiftMd }),
            duration: profile.duration(0.88),
            ease: MOTION_EASE.editorial,
            clearProps: enableRampParallax ? 'opacity' : 'transform,opacity',
          },
          0.1,
        );
        if (img) {
          tl.from(
            img,
            {
              scale: photoScale,
              duration: profile.duration(1.18),
              ease: MOTION_EASE.silk,
              clearProps: 'transform',
            },
            0.1,
          );
        }
        if (tag) {
          tl.from(
            tag,
            {
              y: 8,
              opacity: 0,
              duration: profile.duration(0.6),
              ease: MOTION_EASE.editorial,
              clearProps: 'transform,opacity',
            },
            0.28,
          );
        }
      }
    }

    // Subtle spatial parallax on the offset ramp photograph on fine-pointer wide desktop
    if (enableRampParallax && entranceRow && rampPhoto) {
      subtleParallax(rampPhoto, {
        trigger: entranceRow,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.65,
        from: { y: 14 },
        to: { y: -12 },
      });
    }

    // Row 2: Interior scenes framing the central invitation
    const row2Trigger = activitiesPhoto ?? invitation ?? section;
    if (activitiesPhoto) {
      revealPhoto(activitiesPhoto, {
        tracker: profile,
        trigger: row2Trigger,
        start: MOTION_TRIGGER.reveal,
        y: shiftMd,
        photoScale,
        duration: profile.duration(0.94),
      });
      revealGroup(activitiesPhoto.querySelector('.tour-tag'), {
        tracker: profile,
        trigger: row2Trigger,
        start: MOTION_TRIGGER.reveal,
        y: 8,
        delay: 0.2,
        duration: profile.duration(0.6),
      });
    }

    if (detailsPhoto) {
      revealPhoto(detailsPhoto, {
        tracker: profile,
        trigger: row2Trigger,
        start: MOTION_TRIGGER.reveal,
        y: shiftMd,
        delay: 0.1,
        photoScale,
        duration: profile.duration(0.94),
      });
      revealGroup(detailsPhoto.querySelector('.tour-tag'), {
        tracker: profile,
        trigger: row2Trigger,
        start: MOTION_TRIGGER.reveal,
        y: 8,
        delay: 0.28,
        duration: profile.duration(0.6),
      });
    }
  }

  // 3. Calm central / closing invitation
  if (invitation && invitationItems.length) {
    revealGroup(invitationItems, {
      tracker: profile,
      trigger: invitation,
      start: MOTION_TRIGGER.early,
      y: shiftSm,
      stagger: MOTION_STAGGER.editorial,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }
}
