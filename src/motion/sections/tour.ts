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

  // 1. Editorial header
  revealLines(title, {
    tracker: profile,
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
    delay: 0.14,
    stagger: MOTION_STAGGER.editorial,
    duration: profile.duration(MOTION_DURATION.reveal),
  });

  // 2. Architectural photography layout (tablet & desktop >= 48rem) vs native snap track (mobile)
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
        const img = entrancePhoto.querySelector<HTMLImageElement>('img');
        const tag = entrancePhoto.querySelector<HTMLElement>('.tour-tag');
        tl.from(
          entrancePhoto,
          {
            y: shiftMd,
            opacity: 0,
            duration: profile.duration(0.86),
            ease: MOTION_EASE.editorial,
            clearProps: 'transform,opacity',
          },
          0,
        );
        if (img) {
          tl.from(
            img,
            {
              scale: profile.photoScale(1.06),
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
              y: 10,
              opacity: 0,
              duration: profile.duration(0.58),
              ease: MOTION_EASE.editorial,
              clearProps: 'transform,opacity',
            },
            0.22,
          );
        }
      }

      if (rampPhoto) {
        const img = rampPhoto.querySelector<HTMLImageElement>('img');
        const tag = rampPhoto.querySelector<HTMLElement>('.tour-tag');
        // On wide desktop, scrubbed parallax owns `y` on `.tour-photo--ramp`, so entrance animates opacity only.
        tl.from(
          rampPhoto,
          {
            opacity: 0,
            ...(profile.wide ? {} : { y: shiftMd }),
            duration: profile.duration(0.86),
            ease: MOTION_EASE.editorial,
            clearProps: profile.wide ? 'opacity' : 'transform,opacity',
          },
          0.12,
        );
        if (img) {
          tl.from(
            img,
            {
              scale: profile.photoScale(1.06),
              duration: profile.duration(1.18),
              ease: MOTION_EASE.silk,
              clearProps: 'transform',
            },
            0.12,
          );
        }
        if (tag) {
          tl.from(
            tag,
            {
              y: 10,
              opacity: 0,
              duration: profile.duration(0.58),
              ease: MOTION_EASE.editorial,
              clearProps: 'transform,opacity',
            },
            0.32,
          );
        }
      }
    }

    // Subtle spatial parallax on the offset ramp photograph on wide desktop
    if (profile.wide && entranceRow && rampPhoto) {
      subtleParallax(rampPhoto, {
        trigger: entranceRow,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.55,
        from: { y: 20 },
        to: { y: -18 },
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
        photoScale: profile.photoScale(1.055),
        duration: profile.duration(0.92),
      });
      revealGroup(activitiesPhoto.querySelector('.tour-tag'), {
        tracker: profile,
        trigger: row2Trigger,
        start: MOTION_TRIGGER.reveal,
        y: 10,
        delay: 0.22,
        duration: profile.duration(0.58),
      });
    }

    if (detailsPhoto) {
      revealPhoto(detailsPhoto, {
        tracker: profile,
        trigger: row2Trigger,
        start: MOTION_TRIGGER.reveal,
        y: shiftMd,
        delay: 0.12,
        photoScale: profile.photoScale(1.055),
        duration: profile.duration(0.92),
      });
      revealGroup(detailsPhoto.querySelector('.tour-tag'), {
        tracker: profile,
        trigger: row2Trigger,
        start: MOTION_TRIGGER.reveal,
        y: 10,
        delay: 0.3,
        duration: profile.duration(0.58),
      });
    }
  } else {
    const mobileGallery = section.querySelector<HTMLElement>('.tour-gallery');
    revealGroup(mobileGallery, {
      tracker: profile,
      trigger: mobileGallery ?? section,
      start: MOTION_TRIGGER.reveal,
      y: shiftMd,
      duration: profile.duration(0.76),
    });
  }

  // 3. Calm central / closing invitation
  if (invitation && invitationItems.length) {
    revealGroup(invitationItems, {
      tracker: profile,
      trigger: invitation,
      start: 'top 88%',
      y: shiftSm,
      stagger: MOTION_STAGGER.editorial,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }
}
