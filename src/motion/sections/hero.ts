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

  // If the page reloaded far below the hero or the hero entrance already settled, skip one-shot intro.
  if (!profile.isSettled(hero) && !isAboveViewport(hero)) {
    const shiftSm = profile.distance(MOTION_DISTANCE.sm);
    const shiftMd = profile.distance(MOTION_DISTANCE.md);

    // 1. Masked editorial display typography (leaves `.hero-leaf` intact & unclipped).
    revealLines(title, {
      tracker: profile,
      scrollTrigger: false,
      linesClass: 'motion-line motion-line-hero',
      ignore: leaf ? [leaf] : undefined,
      yPercent: 108,
      duration: profile.duration(MOTION_DURATION.editorial),
      stagger: MOTION_STAGGER.editorial,
      ease: MOTION_EASE.silk,
      delay: 0.04,
    });

    const entrance = gsap.timeline({
      delay: 0.02,
      onComplete() {
        profile.markSettled(hero);
      },
    });

    // 2. Photographic frame stays visibly painted from frame 0 (LCP-safe): gentle lens exhale only.
    if (activeImg) {
      entrance.from(
        activeImg,
        {
          scale: profile.photoScale(1.055),
          duration: profile.duration(MOTION_DURATION.cinema),
          ease: MOTION_EASE.silk,
          clearProps: 'transform',
        },
        0,
      );
    }

    if (waves) {
      // On tablet/desktop, scrubbed parallax owns `y` on `.opening-hero__waves`,
      // so entrance only animates opacity (or scale+opacity on compact screens).
      entrance.from(
        waves,
        {
          opacity: 0,
          ...(profile.tablet ? {} : { scale: 0.975 }),
          duration: profile.duration(1.15),
          ease: MOTION_EASE.editorial,
          clearProps: profile.tablet ? 'opacity' : 'transform,opacity',
        },
        0,
      );
    }

    // 3. Secondary copy and primary oak CTA follow the opening display cadence.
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
        0.22,
      );
    }

    // 4. Botanical oak leaf blooms gently beside "con dignidad."
    if (leaf) {
      entrance.from(
        leaf,
        {
          opacity: 0,
          scale: 0.72,
          rotation: '-=14',
          duration: profile.duration(0.76),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.38,
      );
    }

    // 5. Glass overlays on the photograph settle into equilibrium.
    // On tablet/desktop, scrubbed parallax owns `y` on `mediaExperience`, so animate
    // its opacity separately to maintain strict single-owner transform control.
    const risingOverlays = (
      profile.tablet ? [mediaTour, mediaPaging] : [mediaTour, mediaExperience, mediaPaging]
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
        0.32,
      );
    }

    if (profile.tablet && mediaExperience && mediaExperience.getClientRects().length > 0) {
      entrance.from(
        mediaExperience,
        {
          opacity: 0,
          duration: profile.duration(MOTION_DURATION.reveal),
          ease: MOTION_EASE.editorial,
          clearProps: 'opacity',
        },
        0.38,
      );
    }

    // Only animate the first-visit badge when visible and undocked so hero.ts FLIP keeps ownership.
    if (firstVisit && !firstVisit.hidden && !firstVisit.hasAttribute('data-docked')) {
      entrance.from(
        firstVisit,
        {
          y: shiftSm,
          scale: 0.92,
          opacity: 0,
          duration: profile.duration(0.72),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.44,
      );
    }

    // 6. Credentials glass bar rises subtly to ground the opening composition.
    if (credentials) {
      entrance.from(
        credentials,
        {
          y: Math.min(shiftMd, 16),
          opacity: 0,
          duration: profile.duration(0.68),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0.48,
      );
    }
  }

  // Subtle scroll-linked depth on tablet & desktop only (keeps mobile touch lightweight).
  if (profile.tablet && media) {
    if (photosWrap) {
      // Starting at scale 1 / yPercent 0 preserves exact initial framing; growing to scale 1.1
      // while shifting +4.5% guarantees zero top/bottom gap at every scroll progress.
      subtleParallax(photosWrap, {
        trigger: media,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.4,
        from: { yPercent: 0, scale: 1 },
        to: { yPercent: 4.5, scale: 1.1 },
      });
    }

    if (waves) {
      subtleParallax(waves, {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
        from: { y: 0 },
        to: { y: 38 },
      });
    }

    if (mediaExperience) {
      subtleParallax(mediaExperience, {
        trigger: media,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5,
        from: { y: 0 },
        to: { y: -16 },
      });
    }
  }
}
