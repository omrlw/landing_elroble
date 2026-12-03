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
import { revealGroup, revealLines, subtleParallax } from '../primitives';

export function setupTrustMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#trust-gallery');
  if (!section) return;

  const title = section.querySelector<HTMLElement>('#trust-title');
  const leadParagraph = section.querySelector<HTMLElement>('.trust__message p');
  const media = section.querySelector<HTMLElement>('.trust__media');
  const activeScene =
    section.querySelector<HTMLElement>('.trust__slides[data-photo-state="active"]') ??
    section.querySelector<HTMLElement>('.trust__slides');
  const pagination = section.querySelector<HTMLElement>('.trust__pagination');
  const reasonsContainer = section.querySelector<HTMLElement>('.trust__reasons');
  const reasonRows = [...section.querySelectorAll<HTMLElement>('.trust__reason')];
  const invitation = section.querySelector<HTMLElement>('.trust__invitation');
  const invitationItems = [
    section.querySelector<HTMLElement>('.trust__invitation h3'),
    section.querySelector<HTMLElement>('.trust__invitation p'),
    section.querySelector<HTMLElement>('.trust__visit'),
  ].filter((el): el is HTMLElement => Boolean(el && el.getClientRects().length > 0));

  const shiftMd = profile.distance(MOTION_DISTANCE.md);
  const shiftSm = profile.distance(MOTION_DISTANCE.sm);

  // 1. Soft editorial heading & intro copy
  revealLines(title, {
    tracker: profile,
    simple: profile.compact,
    trigger: section.querySelector('.trust__message') ?? section,
    start: MOTION_TRIGGER.reveal,
    duration: profile.duration(MOTION_DURATION.editorial),
    stagger: MOTION_STAGGER.editorial,
  });

  revealGroup(leadParagraph, {
    tracker: profile,
    trigger: section.querySelector('.trust__message') ?? section,
    start: MOTION_TRIGGER.reveal,
    y: shiftSm,
    delay: 0.14,
    duration: profile.duration(MOTION_DURATION.reveal),
  });

  // 2. Asymmetric photo mosaic cascade (skips inner img scale on mobile/touch for zero GPU hitch)
  if (activeScene && media && !profile.isSettled(media) && !isAboveViewport(media)) {
    const visibleTiles = [...activeScene.querySelectorAll<HTMLElement>('.trust__tile')].filter(
      (tile) => tile.getClientRects().length > 0,
    );
    const photoScale = profile.photoScale(1.038);
    const tileImgs =
      photoScale > 1.001
        ? visibleTiles
            .map((tile) => tile.querySelector<HTMLImageElement>('img'))
            .filter((img): img is HTMLImageElement => Boolean(img))
        : [];

    if (visibleTiles.length) {
      const tl = gsap.timeline({
        onComplete() {
          profile.markSettled(media);
        },
        scrollTrigger: {
          trigger: media,
          start: MOTION_TRIGGER.reveal,
          once: true,
          fastScrollEnd: true,
        },
      });

      tl.from(
        visibleTiles,
        {
          y: shiftMd,
          opacity: 0,
          duration: profile.duration(0.84),
          stagger: visibleTiles.length > 1 ? MOTION_STAGGER.editorial : 0,
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0,
      );

      if (tileImgs.length) {
        tl.from(
          tileImgs,
          {
            scale: photoScale,
            duration: profile.duration(1.08),
            stagger: MOTION_STAGGER.editorial,
            ease: MOTION_EASE.silk,
            clearProps: 'transform',
          },
          0,
        );
      }

      if (pagination) {
        tl.from(
          pagination,
          {
            y: 8,
            opacity: 0,
            duration: profile.duration(0.58),
            ease: MOTION_EASE.editorial,
            clearProps: 'transform,opacity',
          },
          0.22,
        );
      }
    }
  }

  // 3. Interactive editorial reasons (stacked on mobile, staggered list on tablet/desktop)
  if (profile.compact) {
    revealGroup(reasonsContainer, {
      tracker: profile,
      trigger: reasonsContainer ?? section,
      start: MOTION_TRIGGER.reveal,
      y: shiftSm,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  } else if (reasonRows.length) {
    revealGroup(reasonRows, {
      tracker: profile,
      trigger: reasonsContainer ?? reasonRows[0],
      start: MOTION_TRIGGER.reveal,
      y: shiftSm,
      stagger: MOTION_STAGGER.editorial,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }

  // 4. Grounded invitation footer inside the forest card
  if (invitation && invitationItems.length) {
    revealGroup(invitationItems, {
      tracker: profile,
      trigger: invitation,
      start: MOTION_TRIGGER.early,
      y: shiftSm,
      stagger: MOTION_STAGGER.tight,
      duration: profile.duration(0.72),
    });
  }

  // 5. Desktop depth: subtly accentuates the photo mosaic rising above `--trust-surface-top`
  if (profile.desktop && !profile.lightweight && media) {
    subtleParallax(media, {
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      scrub: 0.7,
      from: { y: 12 },
      to: { y: -12 },
    });
  }
}
