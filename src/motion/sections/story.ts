import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_MEDIA,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  createMotionProfile,
  getHeaderOffset,
  isAboveViewport,
} from '../foundations';
import {
  revealGroup,
  revealLines,
  revealPhoto,
  type ChromaticController,
} from '../primitives';
import type { MotionRuntime } from '../runtime';

const STORY_TIMING = {
  handsDriftEnd: 0.36,
  workshopStart: 0.15,
  workshopSettled: 0.41,
  workshopHoldEnd: 0.54,
  tableStart: 0.54,
  tableSettled: 0.81,
  visitStart: 0.79,
  visitDuration: 0.12,
  forestToneAt: 0.62,
} as const;

export function setupStoryMotion(
  runtime: MotionRuntime,
  chromatic: ChromaticController,
): () => void {
  const section = document.querySelector<HTMLElement>('[data-story]');
  if (!section) return () => {};

  const reel = section.querySelector<HTMLElement>('[data-story-reel]');
  const scenes = [...section.querySelectorAll<HTMLElement>('[data-story-scene]')];
  const images = scenes.map((scene) => scene.querySelector<HTMLImageElement>('[data-story-image]'));
  const [hands, workshop, table] = scenes;
  const [portrait, activity, group] = images;
  const workshopFrame = workshop?.querySelector<HTMLElement>('[data-story-frame]');
  const handsCopy = hands?.querySelector<HTMLElement>('.story__copy');
  const workshopCopy = workshop?.querySelector<HTMLElement>('.story__copy');
  const tableCopy = table?.querySelector<HTMLElement>('.story__copy');
  const handsBotany = hands?.querySelector<HTMLElement>('.story__botanical');
  const workshopBotany = workshop?.querySelector<HTMLElement>('.story__botany');
  const detail = section.querySelector<HTMLElement>('[data-story-detail]');
  const visit = section.querySelector<HTMLElement>('[data-story-visit]');
  const cues = [...section.querySelectorAll<HTMLElement>('[data-story-cue]')];

  if (
    !reel ||
    !hands ||
    !workshop ||
    !table ||
    !portrait ||
    !activity ||
    !group ||
    !workshopFrame ||
    !handsCopy ||
    !workshopCopy ||
    !tableCopy ||
    !detail ||
    !visit ||
    cues.length !== 3
  ) {
    return () => {};
  }

  const chapters = [
    { destination: workshop, cue: cues[0], stop: 0.47 },
    { destination: table, cue: cues[1], stop: 0.86 },
    { destination: visit, cue: cues[2], stop: 0.95 },
  ].map((chapter) => ({ ...chapter, id: chapter.destination.id }));

  const readChapter = () => chapters.find(({ id }) => `#${id}` === location.hash);
  let resumeFrame = 0;
  let resumeAt: HTMLElement | undefined;

  const media = gsap.matchMedia();

  media.add(
    {
      allowMotion: MOTION_MEDIA.allowMotion,
      cinema: MOTION_MEDIA.storyDesktop,
      phoneCinema: MOTION_MEDIA.storyPhone,
      phone: MOTION_MEDIA.phone,
      tablet: MOTION_MEDIA.tablet,
      desktop: MOTION_MEDIA.desktop,
      wide: MOTION_MEDIA.wide,
      finePointer: MOTION_MEDIA.finePointer,
    },
    ({ conditions }) => {
      if (!conditions?.allowMotion) {
        chromatic.setStoryForestActive(false);
        return;
      }

      const profile = createMotionProfile(conditions, runtime);
      const isCinema = Boolean(conditions.cinema || conditions.phoneCinema);

      // ── Non-Cinema Photo Essay Flow (tablets, short screens, landscape phones) ──
      if (!isCinema) {
        const shiftMd = profile.distance(MOTION_DISTANCE.md);
        const shiftSm = profile.distance(MOTION_DISTANCE.sm);

        for (const scene of scenes) {
          const heading = scene.querySelector<HTMLElement>('h2, h3');
          const paragraph = scene.querySelector<HTMLElement>('.story__copy p');
          const botany = scene.querySelector<HTMLElement>('.story__botany');
          const frame = scene.querySelector<HTMLElement>('[data-story-frame]');

          revealLines(heading, {
            tracker: profile,
            simple: profile.compact,
            trigger: scene,
            start: MOTION_TRIGGER.reveal,
            duration: profile.duration(MOTION_DURATION.editorial),
            stagger: MOTION_STAGGER.editorial,
          });

          revealGroup([paragraph, botany], {
            tracker: profile,
            trigger: scene,
            start: MOTION_TRIGGER.reveal,
            y: shiftSm,
            delay: 0.14,
            duration: profile.duration(MOTION_DURATION.reveal),
            stagger: MOTION_STAGGER.tight,
          });

          revealPhoto(frame, {
            tracker: profile,
            trigger: frame ?? scene,
            start: MOTION_TRIGGER.reveal,
            y: shiftMd,
            photoScale: profile.photoScale(1.036),
            duration: profile.duration(MOTION_DURATION.photo),
          });

          if (!profile.lightweight) {
            const glints = [...scene.querySelectorAll<SVGPathElement>('.ambient-light__glint')];
            if (glints.length) {
              gsap.fromTo(
                glints,
                { strokeDashoffset: 24 },
                {
                  strokeDashoffset: -86,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: scene,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 0.8,
                  },
                },
              );
            }
          }
        }

        revealGroup(visit, {
          tracker: profile,
          trigger: visit,
          start: MOTION_TRIGGER.early,
          y: shiftSm,
          duration: profile.duration(MOTION_DURATION.reveal),
        });

        ScrollTrigger.create({
          trigger: table,
          start: 'top 42%',
          end: 'bottom 42%',
          onToggle: (self) => chromatic.setStoryForestActive(self.isActive),
        });

        return () => {
          chromatic.setStoryForestActive(false);
        };
      }

      // ── Protagonist Sticky Cinema Stage ──
      cancelAnimationFrame(resumeFrame);
      const boundary = getHeaderOffset() + 2;
      const initialReader =
        resumeAt ??
        (visit.contains(document.activeElement)
          ? visit
          : scenes.find((scene) => {
              const { top, bottom } = scene.getBoundingClientRect();
              return top <= boundary && boundary < bottom;
            }));
      const initialChapter = initialReader && readChapter();
      resumeAt = undefined;

      section.setAttribute('data-story-cinema', '');

      // Stacked frames can enter before native lazy loading detects subsequent chapters.
      const preload = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          for (const image of [...images, detail.querySelector('img')]) {
            if (image?.getClientRects().length) image.loading = 'eager';
          }
          preload.disconnect();
        },
        { rootMargin: '720px 0px' },
      );
      preload.observe(reel);

      // Native fragment links land cleanly on the settled frames along the scroll track.
      for (const { cue, destination, id, stop } of chapters) {
        cue.id = id;
        destination.removeAttribute('id');
        cue.style.setProperty('--cue-progress', String(stop));
      }

      visit.inert = true;

      const compact = Boolean(conditions.phoneCinema);

      // On desktop, give Chapter 1 a gentle entrance as Story approaches.
      // On phones, keep Chapter 1 immediately grounded so entering the sticky stage is hitch-free.
      if (!compact && !profile.isSettled(hands) && !isAboveViewport(section)) {
        const handsHeading = hands.querySelector<HTMLElement>('#story-title');
        const handsParagraph = hands.querySelector<HTMLElement>('.story__copy p');
        const handsFrame = hands.querySelector<HTMLElement>('[data-story-frame]');

        revealLines(handsHeading, {
          tracker: profile,
          trigger: section,
          start: MOTION_TRIGGER.reveal,
          duration: profile.duration(MOTION_DURATION.editorial),
          stagger: MOTION_STAGGER.editorial,
        });

        revealGroup([handsParagraph, hands.querySelector('.story__botany')], {
          tracker: profile,
          trigger: section,
          start: MOTION_TRIGGER.reveal,
          y: profile.distance(MOTION_DISTANCE.sm),
          delay: 0.14,
          duration: profile.duration(MOTION_DURATION.reveal),
        });

        if (handsFrame) {
          gsap.from(handsFrame, {
            y: profile.distance(MOTION_DISTANCE.md),
            opacity: 0,
            duration: profile.duration(0.88),
            ease: MOTION_EASE.editorial,
            clearProps: 'transform,opacity',
            onComplete() {
              profile.markSettled(hands);
            },
            scrollTrigger: {
              trigger: section,
              start: MOTION_TRIGGER.reveal,
              once: true,
              fastScrollEnd: true,
            },
          });
        }
      }

      const events = new AbortController();
      const playhead = { progress: 0 };

      const {
        handsDriftEnd,
        workshopStart,
        workshopSettled,
        workshopHoldEnd,
        tableStart,
        tableSettled,
        visitStart,
        visitDuration,
        forestToneAt,
      } = STORY_TIMING;

      const workshopDuration = workshopSettled - workshopStart;
      const workshopMidpoint = (workshopStart + workshopSettled) / 2;
      const tableDuration = tableSettled - tableStart;
      const tableMidpoint = (tableStart + tableSettled) / 2;
      const copyRise = compact ? 12 : 20;
      const photoScale = 1.06;

      // Guard every DOM write so `onUpdate` causes zero redundant style invalidations per frame.
      const updateScene = (scene: HTMLElement, covered: boolean, available: boolean) => {
        const inert = !available;
        if (scene.inert !== inert) {
          if (inert && scene.contains(document.activeElement)) {
            section.focus({ preventScroll: true });
          }
          scene.inert = inert;
        }
        if (scene.hasAttribute('data-story-covered') !== covered) {
          scene.toggleAttribute('data-story-covered', covered);
        }
      };

      const render = () => {
        const { progress } = playhead;
        updateScene(hands, progress >= workshopSettled, progress < workshopMidpoint);
        updateScene(
          workshop,
          progress < workshopStart || progress >= tableSettled,
          progress >= workshopMidpoint && progress < tableMidpoint,
        );
        updateScene(table, progress < tableStart, progress >= tableMidpoint);

        const lockVisit = progress < visitStart + visitDuration * 0.85;
        if (visit.inert !== lockVisit) {
          if (lockVisit && visit.contains(document.activeElement)) {
            section.focus({ preventScroll: true });
          }
          visit.inert = lockVisit;
        }

        chromatic.setStoryForestActive(progress >= forestToneAt);
      };

      const timeline = gsap.timeline({
        defaults: { ease: MOTION_EASE.breath, force3D: compact ? 'auto' : true },
        scrollTrigger: {
          trigger: reel,
          start: () => 'top ' + getComputedStyle(document.documentElement).scrollPaddingTop,
          end: 'bottom bottom',
          scrub: compact ? 0.1 : 0.34,
          invalidateOnRefresh: true,
        },
      });

      const trigger = timeline.scrollTrigger;

      timeline
        // Master progress tracker
        .to(playhead, { progress: 1, ease: 'none', duration: 1 }, 0)

        // Chapter 1 — Hands creating: organic lens depth & floating inset detail
        .to(detail, { y: compact ? -8 : -16, duration: handsDriftEnd, ...(!compact && { scale: 1.038 }) }, 0.05);

      if (!compact) {
        timeline.to(portrait, { scale: photoScale, duration: handsDriftEnd }, 0.05);
        timeline.to(handsCopy, { y: -14, duration: 0.22 }, 0.14);
        if (handsBotany) {
          timeline.to(handsBotany, { y: -10, rotation: -3, duration: 0.3 }, 0.06);
        }
      }

      // Chapter 2 — Garden circle: measured arrival + serene breathing hold
      timeline
        .fromTo(workshop, { opacity: 0 }, { opacity: 1, duration: workshopDuration }, workshopStart)
        .fromTo(
          workshopFrame,
          { y: compact ? 14 : 26, ...(!compact && { scale: 0.972 }) },
          { y: 0, duration: workshopDuration, ...(!compact && { scale: 1 }) },
          workshopStart,
        )
        .fromTo(
          workshopCopy,
          { y: copyRise },
          { y: 0, ease: MOTION_EASE.editorial, duration: workshopDuration * 0.56 },
          workshopMidpoint,
        );

      if (!compact) {
        timeline.fromTo(activity, { scale: photoScale }, { scale: 1, duration: workshopDuration }, workshopStart);
        timeline.to(
          activity,
          { scale: 1.018, ease: 'none', duration: workshopHoldEnd - workshopSettled },
          workshopSettled,
        );
        if (workshopBotany) {
          timeline.fromTo(
            workshopBotany,
            { y: 10 },
            { y: 0, ease: MOTION_EASE.editorial, duration: workshopDuration * 0.6 },
            workshopMidpoint,
          );
        }
      }

      // Chapter 3 — Warmth together: chromatic forest immersion + calm CTA arrival
      timeline
        .fromTo(
          table,
          { opacity: 0, y: compact ? 14 : 24, ...(!compact && { scale: 0.978 }) },
          { opacity: 1, y: 0, duration: tableDuration, ...(!compact && { scale: 1 }) },
          tableStart,
        )
        .fromTo(
          tableCopy,
          { y: copyRise },
          { y: 0, ease: MOTION_EASE.editorial, duration: tableDuration * 0.55 },
          tableMidpoint,
        )
        .fromTo(
          visit,
          { y: compact ? 10 : 16, opacity: 0 },
          { y: 0, opacity: 1, ease: MOTION_EASE.editorial, duration: visitDuration },
          visitStart,
        );

      if (!compact) {
        timeline.fromTo(group, { scale: photoScale }, { scale: 1, duration: tableDuration + 0.04 }, tableStart);
      }

      // SVG strokeDashoffset glints run strictly on fine-pointer desktop (zero mobile SVG paint cost).
      if (!compact && !profile.lightweight) {
        const handsGlints = [...hands.querySelectorAll<SVGPathElement>('.ambient-light__glint')];
        const workshopGlints = [...workshop.querySelectorAll<SVGPathElement>('.ambient-light__glint')];
        const tableGlints = [...table.querySelectorAll<SVGPathElement>('.ambient-light__glint')];

        if (handsGlints.length) {
          timeline.fromTo(
            handsGlints,
            { strokeDashoffset: 24 },
            { strokeDashoffset: -72, ease: 'none', duration: workshopSettled },
            0,
          );
        }
        if (workshopGlints.length) {
          timeline.fromTo(
            workshopGlints,
            { strokeDashoffset: 28 },
            { strokeDashoffset: -64, ease: 'none', duration: tableStart - workshopStart },
            workshopStart,
          );
        }
        if (tableGlints.length) {
          timeline.fromTo(
            tableGlints,
            { strokeDashoffset: 24 },
            { strokeDashoffset: -74, ease: 'none', duration: 1 - tableStart },
            tableStart,
          );
        }
      }

      timeline.eventCallback('onUpdate', render);
      render();

      const jumpTo = (target: HTMLElement) => {
        runtime.stopScrollInertia();
        target.scrollIntoView({ behavior: 'instant' });
        ScrollTrigger.update();
        trigger?.getTween()?.progress(1);
        render();
      };

      window.addEventListener(
        'hashchange',
        () => {
          const chapter = readChapter();
          if (!chapter) return;
          jumpTo(chapter.cue);
          chapter.destination.focus({ preventScroll: true });
        },
        { signal: events.signal },
      );

      const frame = requestAnimationFrame(() => {
        runtime.scheduleRefresh();
        if (initialChapter) {
          jumpTo(initialChapter.cue);
        } else if (initialReader) {
          const chapter = chapters.find(({ destination }) => destination === initialReader);
          jumpTo(chapter?.cue ?? section);
        }
      });

      return () => {
        cancelAnimationFrame(frame);
        events.abort();
        preload.disconnect();
        chromatic.setStoryForestActive(false);

        const y = window.scrollY;
        if (trigger && y >= trigger.start && y <= trigger.end) {
          // GSAP has reverted the playhead by the time matchMedia runs cleanup.
          const progress = (y - trigger.start) / Math.max(1, trigger.end - trigger.start);
          resumeAt = visit.contains(document.activeElement)
            ? visit
            : progress >= tableMidpoint
              ? table
              : progress >= workshopMidpoint
                ? workshop
                : hands;
          resumeFrame = requestAnimationFrame(() => {
            resumeAt?.scrollIntoView({ behavior: 'instant' });
            resumeAt = undefined;
          });
        }

        section.removeAttribute('data-story-cinema');
        for (const scene of scenes) {
          scene.inert = false;
          scene.removeAttribute('data-story-covered');
        }
        for (const { cue, destination, id } of chapters) {
          destination.id = id;
          cue.removeAttribute('id');
          cue.style.removeProperty('--cue-progress');
        }
        visit.inert = false;
        runtime.scheduleRefresh();
      };
    },
  );

  return () => {
    media.revert();
    cancelAnimationFrame(resumeFrame);
  };
}
