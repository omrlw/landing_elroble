import gsap from 'gsap';
import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SCALE,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  type MotionProfile,
} from '../foundations';
import { batchReveal, revealGroup, revealLines, subtleParallax } from '../primitives';

export function setupProgramMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#programa');
  if (!section) return;

  const heading = section.querySelector<HTMLElement>('.program-heading');
  const title = section.querySelector<HTMLElement>('#program-title');
  // Target `<p>` rather than `.program-heading > div` so CSS docked-badge `translate` is untouched.
  const headingCopy = [...section.querySelectorAll<HTMLElement>('.program-heading p')].filter(
    (el) => el.getClientRects().length > 0,
  );
  const cards = [...section.querySelectorAll<HTMLElement>('.program-card')];
  const invitation = section.querySelector<HTMLElement>('.program-invitation');
  const invitationItems = invitation
    ? [...invitation.children].filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el.getClientRects().length > 0,
      )
    : [];
  const leftLeaves = section.querySelector<HTMLElement>('.program-leaves--left');
  const rightLeaves = section.querySelector<HTMLElement>('.program-leaves--right');

  const shiftMd = profile.distance(MOTION_DISTANCE.md);
  const shiftSm = profile.distance(MOTION_DISTANCE.sm);

  // 1. Heading & intro
  revealLines(title, {
    tracker: profile,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    duration: profile.duration(MOTION_DURATION.editorial),
    stagger: MOTION_STAGGER.editorial,
    ease: MOTION_EASE.silk,
  });

  revealGroup(headingCopy, {
    tracker: profile,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    y: shiftSm,
    delay: 0.16,
    duration: profile.duration(MOTION_DURATION.reveal),
  });

  // 2. Collective bento choreography by visual row + synchronized internal photo exhale
  if (cards.length) {
    batchReveal(cards, {
      tracker: profile,
      start: MOTION_TRIGGER.reveal,
      interval: 0.08,
      batchMax: profile.wide ? 3 : profile.tablet ? 2 : 1,
      y: shiftMd,
      scale: MOTION_SCALE.cardSubtle,
      duration: profile.duration(0.76),
      stagger: MOTION_STAGGER.editorial,
      ease: MOTION_EASE.editorial,
      onBatchEnter(batch) {
        const imgs = batch
          .map((card) => card.querySelector<HTMLImageElement>('.program-photo img'))
          .filter((img): img is HTMLImageElement => Boolean(img));
        if (!imgs.length) return;
        gsap.from(imgs, {
          scale: profile.photoScale(1.055),
          duration: profile.duration(1.02),
          stagger: MOTION_STAGGER.editorial,
          ease: MOTION_EASE.silk,
          clearProps: 'transform',
        });
      },
    });
  }

  // 3. Closing invitation
  if (invitation && invitationItems.length) {
    revealGroup(invitationItems, {
      tracker: profile,
      trigger: invitation,
      start: 'top 90%',
      y: shiftSm,
      stagger: MOTION_STAGGER.editorial,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }

  // 4. Desktop botanical leaf drift via `--leaf-drift` CSS variable (preserves scale: -1 1 & rotate)
  if (profile.wide) {
    if (leftLeaves) {
      subtleParallax(leftLeaves, {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.65,
        from: { '--leaf-drift': '20px' },
        to: { '--leaf-drift': '-22px' },
      });
    }
    if (rightLeaves) {
      subtleParallax(rightLeaves, {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.65,
        from: { '--leaf-drift': '-16px' },
        to: { '--leaf-drift': '18px' },
      });
    }
  }
}
