import gsap from 'gsap';
import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_STAGGER,
  isAboveViewport,
  type MotionProfile,
} from '../foundations';
import { revealLines, subtleParallax } from '../primitives';

export function setupHeroMotion(profile: MotionProfile): void {
  const hero = document.querySelector<HTMLElement>('.opening-hero');
  if (!hero) return;

  const title = hero.querySelector<HTMLElement>('#opening-title');
  const leaf = hero.querySelector<HTMLElement>('.hero-leaf');
  const waves = hero.querySelector<HTMLElement>('.opening-hero__waves');
  const introCopy = hero.querySelector<HTMLElement>('.opening-hero__intro p');
  const introCta = hero.querySelector<HTMLElement>('.opening-hero__discover');
  const media = hero.querySelector<HTMLElement>('.hero-media');
  const photosWrap = hero.querySelector<HTMLElement>('.hero-media__photos');
  const activeImg =
    hero.querySelector<HTMLImageElement>('.hero-media__scene[data-photo-state="active"] img') ??
    hero.querySelector<HTMLImageElement>('.hero-media__scene img');
  const mediaTour = hero.querySelector<HTMLElement>('.hero-media__tour');
  const mediaExperience = hero.querySelector<HTMLElement>('.hero-media__experience');
  const mediaPaging = hero.querySelector<HTMLElement>('.hero-media__paging');
  const firstVisit = hero.querySelector<HTMLElement>('[data-first-visit]');
  const credentials = hero.querySelector<HTMLElement>('.opening-hero__credentials');

  const enableParallax = profile.tablet && !profile.lightweight;

  // If the page reloaded far below the hero or the hero entrance already settled, skip one-shot intro.
  if (!profile.isSettled(hero) && !isAboveViewport(hero)) {
    const shiftSm = profile.distance(MOTION_DISTANCE.sm);
    const shiftMd = profile.distance(MOTION_DISTANCE.md);

    // 1. Soft editorial display arrival (masked lines on tablet/desktop, lightweight fade-rise on phone).
    revealLines(title, {
      tracker: profile,
      simple: profile.compact,
      scrollTrigger: false,
      linesClass: 'motion-line motion-line-hero',
      ignore: leaf ? [leaf] : undefined,
      yPercent: 68,
      fade: true,
      duration: profile.duration(MOTION_DURATION.editorial),
      stagger: MOTION_STAGGER.editorial,
      ease: MOTION_EASE.silk,
      delay: 0.03,
    });

    const entrance = gsap.timeline({
      delay: 0.02,
      onComplete() {
        profile.markSettled(hero);
      },
    });

    // 2. Photographic frame stays visibly painted from frame 0 (LCP-safe): gentle lens exhale on desktop.
    const heroPhotoScale = profile.photoScale(1.038);
    if (activeImg && heroPhotoScale > 1.001) {
      entrance.from(
        activeImg,
        {
          scale: heroPhotoScale,
          duration: profile.duration(MOTION_DURATION.cinema),
          ease: MOTION_EASE.silk,
          clearProps: 'transform',
        },
        0,
      );
    }

    if (waves) {
      entrance.from(
        waves,
        {
          opacity: 0,
          duration: profile.duration(1.1),
          ease: MOTION_EASE.editorial,
          clearProps: 'opacity',
        },
        0,
      );
    }

    // 3. Secondary copy and primary oak CTA follow softly.
    const leadFollow = [introCopy, introCta].filter((el): el is HTMLElement => Boolean(el));
    if (leadFollow.length) {
      entrance.from(
        leadFollow,
        {
          y: shiftSm,
          opacity: 0,
          duration: profile.duration(MOTION_DURATION.reveal),
          stagger: MOTION_STAGGER.editorial,
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.18,
      );
    }

    // 4. Botanical oak leaf blooms delicately beside the final word.
    if (leaf) {
      entrance.from(
        leaf,
        {
          opacity: 0,
          ...(profile.lightweight ? {} : { scale: 0.84, rotation: '-=10' }),
          duration: profile.duration(0.76),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.34,
      );
    }

    // 5. Glass overlays settle smoothly; on desktop parallax owns `y` on `mediaExperience`.
    const risingOverlays = (
      enableParallax ? [mediaTour, mediaPaging] : [mediaTour, mediaExperience, mediaPaging]
    ).filter((el): el is HTMLElement => Boolean(el && el.getClientRects().length > 0));

    if (risingOverlays.length) {
      entrance.from(
        risingOverlays,
        {
          y: shiftSm,
          opacity: 0,
          duration: profile.duration(MOTION_DURATION.reveal),
          stagger: MOTION_STAGGER.tight,
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.28,
      );
    }

    if (enableParallax && mediaExperience && mediaExperience.getClientRects().length > 0) {
      entrance.from(
        mediaExperience,
        {
          opacity: 0,
          duration: profile.duration(MOTION_DURATION.reveal),
          ease: MOTION_EASE.editorial,
          clearProps: 'opacity',
        },
        0.32,
      );
    }

    // Only animate the first-visit badge when visible and undocked so hero.ts FLIP keeps ownership.
    if (firstVisit && !firstVisit.hidden && !firstVisit.hasAttribute('data-docked')) {
      entrance.from(
        firstVisit,
        {
          y: shiftSm,
          opacity: 0,
          duration: profile.duration(0.74),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.38,
      );
    }

    // 6. Credentials glass bar rises gently to ground the opening composition.
    if (credentials) {
      entrance.from(
        credentials,
        {
          y: Math.min(shiftMd, 10),
          opacity: 0,
          duration: profile.duration(0.72),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.4,
      );
    }
  }

  // Gentle scroll-linked depth strictly on fine-pointer desktop/tablet screens.
  if (enableParallax && media) {
    if (photosWrap) {
      // Scale 1 -> 1.07 covers yPercent 0 -> 3.2 with zero top/bottom gap at any scroll position.
      subtleParallax(photosWrap, {
        trigger: media,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5,
        from: { yPercent: 0, scale: 1 },
        to: { yPercent: 3.2, scale: 1.07 },
      });
    }

    if (waves) {
      subtleParallax(waves, {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.7,
        from: { y: 0 },
        to: { y: 24 },
      });
    }

    if (mediaExperience) {
      subtleParallax(mediaExperience, {
        trigger: media,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
        from: { y: 0 },
        to: { y: -11 },
      });
    }
  }
}
