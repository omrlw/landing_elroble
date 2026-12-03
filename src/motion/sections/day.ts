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

export function setupDayMotion(profile: MotionProfile): void {
  const section = document.querySelector<HTMLElement>('#centro-de-dia');
  if (!section) return;

  const heading = section.querySelector<HTMLElement>('.day__heading');
  const title = section.querySelector<HTMLElement>('#day-title');
  const descriptions = [...section.querySelectorAll<HTMLElement>('.day__description p')].filter(
    (p) => p.getClientRects().length > 0,
  );
  const composition = section.querySelector<HTMLElement>('.day__composition');
  const activeScene =
    section.querySelector<HTMLElement>('.day__scene[data-photo-state="active"]') ??
    section.querySelector<HTMLElement>('.day__scene');
  const activePhoto = activeScene?.querySelector<HTMLElement>('.day__photo');
  const activePreview = activeScene?.querySelector<HTMLElement>('.day__preview');
  const allPreviews = [...section.querySelectorAll<HTMLElement>('.day__preview')];
  const pagination = section.querySelector<HTMLElement>('.day__pagination');
  const panel = section.querySelector<HTMLElement>('.day__panel');
  const activityRows = [...section.querySelectorAll<HTMLElement>('.day__activity')];
  const facilities = section.querySelector<HTMLElement>('.day__facilities');
  const facilityImgs = [...section.querySelectorAll<HTMLImageElement>('.day__facilities img')];
  const invite = section.querySelector<HTMLElement>('.day__invite');
  const inviteCopy = section.querySelector<HTMLElement>('.day__invite-copy');
  const acorns = section.querySelector<HTMLElement>('.day__acorns');

  const shiftMd = profile.distance(MOTION_DISTANCE.md);
  const shiftSm = profile.distance(MOTION_DISTANCE.sm);
  const enablePreviewParallax = profile.desktop && !profile.lightweight;

  // 1. Heading lines + intro narrative
  revealLines(title, {
    tracker: profile,
    simple: profile.compact,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    duration: profile.duration(MOTION_DURATION.editorial),
    stagger: MOTION_STAGGER.editorial,
  });

  revealGroup(descriptions, {
    tracker: profile,
    trigger: heading ?? section,
    start: MOTION_TRIGGER.reveal,
    y: shiftSm,
    delay: 0.14,
    stagger: MOTION_STAGGER.tight,
    duration: profile.duration(MOTION_DURATION.reveal),
  });

  // 2. Active lead photo + offset preview + interactive forest panel
  if (composition && !profile.isSettled(composition) && !isAboveViewport(composition)) {
    revealPhoto(activePhoto, {
      tracker: profile,
      trigger: composition,
      start: MOTION_TRIGGER.reveal,
      y: shiftMd,
      photoScale: profile.photoScale(1.036),
      duration: profile.duration(MOTION_DURATION.photo),
    });

    if (activePreview && activePreview.getClientRects().length > 0 && !profile.isSettled(activePreview)) {
      const photoScale = profile.photoScale(1.038);
      const previewImg = photoScale > 1.001 ? activePreview.querySelector<HTMLImageElement>('img') : null;
      const tl = gsap.timeline({
        delay: 0.08,
        onComplete() {
          profile.markSettled(activePreview);
        },
        scrollTrigger: {
          trigger: composition,
          start: MOTION_TRIGGER.reveal,
          once: true,
          fastScrollEnd: true,
        },
      });
      tl.from(
        activePreview,
        {
          opacity: 0,
          ...(enablePreviewParallax ? {} : { y: shiftMd }),
          duration: profile.duration(0.84),
          ease: MOTION_EASE.editorial,
          clearProps: enablePreviewParallax ? 'opacity' : 'transform,opacity',
        },
        0,
      );
      if (previewImg) {
        tl.from(
          previewImg,
          {
            scale: photoScale,
            duration: profile.duration(1.06),
            ease: MOTION_EASE.silk,
            clearProps: 'transform',
          },
          0,
        );
      }
    }

    if (pagination) {
      revealGroup(pagination, {
        tracker: profile,
        trigger: composition,
        start: MOTION_TRIGGER.reveal,
        y: 8,
        delay: 0.18,
        duration: profile.duration(0.58),
      });
    }

    if (panel && !profile.isSettled(panel)) {
      const tl = gsap.timeline({
        onComplete() {
          profile.markSettled(panel, composition);
        },
        scrollTrigger: {
          trigger: panel,
          start: MOTION_TRIGGER.reveal,
          once: true,
          fastScrollEnd: true,
        },
      });
      tl.from(
        panel,
        {
          y: shiftMd,
          opacity: 0,
          duration: profile.duration(0.82),
          ease: MOTION_EASE.editorial,
          clearProps: 'transform,opacity',
        },
        0,
      );
      if (!profile.compact && activityRows.length) {
        tl.from(
          activityRows,
          {
            y: 10,
            opacity: 0,
            duration: profile.duration(0.64),
            stagger: MOTION_STAGGER.editorial,
            ease: MOTION_EASE.editorial,
            clearProps: 'transform,opacity',
          },
          0.14,
        );
      }
    }
  }

  // 3. Synchronized desktop parallax across ALL scenes' preview tiles so switching
  // activities mid-scroll maintains continuous vertical alignment without any jump.
  if (enablePreviewParallax && composition && allPreviews.length) {
    subtleParallax(allPreviews, {
      trigger: composition,
      start: 'top bottom',
      end: 'bottom top',
      scrub: 0.65,
      from: { y: 12 },
      to: { y: -12 },
    });
  }

  // 4. Facilities photographic pair & closing invitation
  if (facilities && facilityImgs.length) {
    revealGroup(facilityImgs, {
      tracker: profile,
      trigger: facilities,
      start: MOTION_TRIGGER.reveal,
      y: shiftMd,
      stagger: MOTION_STAGGER.editorial,
      duration: profile.duration(0.82),
    });
  }

  if (invite) {
    revealGroup([inviteCopy, acorns], {
      tracker: profile,
      trigger: invite,
      start: MOTION_TRIGGER.early,
      y: shiftSm,
      stagger: MOTION_STAGGER.editorial,
      duration: profile.duration(MOTION_DURATION.reveal),
    });
  }
}
