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
import { revealGroup, revealLines } from '../primitives';

/**
 * Comunidad y Contacto — Cohesive, warm closing chapter and accessible footer.
 */
export function setupCommunityMotion(profile: MotionProfile): void {
  const closing = document.querySelector<HTMLElement>('.closing');
  if (!closing) return;

  const community = closing.querySelector<HTMLElement>('#comunidad');
  const footer = closing.querySelector<HTMLElement>('#contacto');
  const shiftMd = profile.distance(MOTION_DISTANCE.md);
  const shiftSm = profile.distance(MOTION_DISTANCE.sm);

  // 1. Elevated warm paper community card
  if (community) {
    const oak = community.querySelector<HTMLElement>('.community-oak');
    const title = community.querySelector<HTMLElement>('#community-heading');
    const descriptions = [
      ...community.querySelectorAll<HTMLElement>(
        '.community-description, .community-compact-description',
      ),
    ].filter((el) => el.getClientRects().length > 0);
    // Target `.poster` anchor (not parent `<li>`, which applies CSS `translate` at tablet).
    const posters = [...community.querySelectorAll<HTMLElement>('.posters .poster')].filter(
      (el) => el.getClientRects().length > 0,
    );
    const profileLinks = community.querySelector<HTMLElement>('.profile-links');

    // On desktop/tablet lift the elevated paper card subtly; on phones skip animating the
    // whole shadowed card wrapper so mobile GPUs avoid large layer promotion.
    if (!profile.compact) {
      revealGroup(community, {
        tracker: profile,
        trigger: community,
        start: MOTION_TRIGGER.early,
        y: shiftMd,
        duration: profile.duration(0.84),
      });
    }

    revealGroup(oak, {
      tracker: profile,
      trigger: community,
      start: MOTION_TRIGGER.reveal,
      y: 8,
      duration: profile.duration(0.72),
    });

    revealLines(title, {
      tracker: profile,
      simple: profile.compact,
      trigger: community,
      start: MOTION_TRIGGER.reveal,
      duration: profile.duration(MOTION_DURATION.editorial),
      stagger: MOTION_STAGGER.editorial,
      delay: 0.06,
    });

    revealGroup(descriptions, {
      tracker: profile,
      trigger: community,
      start: MOTION_TRIGGER.reveal,
      y: shiftSm,
      delay: 0.14,
      duration: profile.duration(0.72),
    });

    const postersList = community.querySelector<HTMLElement>('.posters');
    if (posters.length && postersList && !profile.isSettled(postersList) && !isAboveViewport(community)) {
      const photoScale = profile.photoScale(1.036);
      const posterImgs =
        photoScale > 1.001
          ? posters
              .map((poster) => poster.querySelector<HTMLImageElement>('.poster-image'))
              .filter((img): img is HTMLImageElement => Boolean(img))
          : [];

      const tl = gsap.timeline({
        onComplete() {
          profile.markSettled(postersList);
        },
        scrollTrigger: {
          trigger: postersList,
          start: MOTION_TRIGGER.reveal,
          once: true,
          fastScrollEnd: true,
        },
      });

      tl.from(
        posters,
        {
          y: shiftMd,
          opacity: 0,
          duration: profile.duration(0.8),
          stagger: posters.length > 1 ? MOTION_STAGGER.editorial : 0,
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0,
      );

      if (posterImgs.length) {
        tl.from(
          posterImgs,
          {
            scale: photoScale,
            duration: profile.duration(1.06),
            stagger: MOTION_STAGGER.editorial,
            ease: MOTION_EASE.silk,
            clearProps: 'transform',
          },
          0,
        );
      }
    }

    revealGroup(profileLinks, {
      tracker: profile,
      trigger: profileLinks ?? community,
      start: MOTION_TRIGGER.early,
      y: shiftSm,
      duration: profile.duration(0.68),
    });
  }

  // 2. Grounded, dignified footer — contact actions always clear and immediate
  if (footer) {
    const contactDetails = footer.querySelector<HTMLElement>('.contact-details');
    const mainBlocks = [
      footer.querySelector<HTMLElement>('.footer-brand'),
      footer.querySelector<HTMLElement>('.footer-navigation'),
      ...(contactDetails
        ? [contactDetails]
        : [
            footer.querySelector<HTMLElement>('.contact-title'),
            footer.querySelector<HTMLElement>('address'),
          ]),
    ].filter((el): el is HTMLElement => Boolean(el && el.getClientRects().length > 0));
    const meta = footer.querySelector<HTMLElement>('.footer-meta');

    revealGroup(mainBlocks, {
      tracker: profile,
      trigger: footer,
      start: MOTION_TRIGGER.early,
      y: shiftSm,
      stagger: MOTION_STAGGER.editorial,
      duration: profile.duration(0.72),
    });

    revealGroup(meta, {
      tracker: profile,
      trigger: meta ?? footer,
      start: 'top 97%',
      y: 8,
      duration: profile.duration(0.6),
    });
  }
}
