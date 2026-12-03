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
          const glints = [...scene.querySelectorAll<SVGPathElement>('.ambient-light__glint')];

          revealLines(heading, {
            tracker: profile,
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
            delay: 0.16,
            duration: profile.duration(MOTION_DURATION.reveal),
            stagger: MOTION_STAGGER.tight,
          });

          revealPhoto(frame, {
            tracker: profile,
            trigger: frame ?? scene,
            start: MOTION_TRIGGER.reveal,
            y: shiftMd,
            photoScale: profile.photoScale(1.05),
            duration: profile.duration(MOTION_DURATION.photo),
          });

          if (glints.length) {
            gsap.fromTo(
              glints,
              { strokeDashoffset: 26 },
              {
                strokeDashoffset: -90,
                ease: 'none',
                scrollTrigger: {
                  trigger: scene,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.7,
                },
              },
            );
          }
        }

        revealGroup(visit, {
          tracker: profile,
          trigger: visit,
          start: 'top 90%',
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

      // Chapter 1 opening arrival as the section approaches the sticky threshold (once).
      if (!profile.isSettled(hands) && !isAboveViewport(section)) {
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
          delay: 0.15,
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
      const compact = Boolean(conditions.phoneCinema);
      const playhead = { progress: 0 };

      const handsGlints = [...hands.querySelectorAll<SVGPathElement>('.ambient-light__glint')];
      const workshopGlints = [...workshop.querySelectorAll<SVGPathElement>('.ambient-light__glint')];
      const tableGlints = [...table.querySelectorAll<SVGPathElement>('.ambient-light__glint')];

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
      const copyRise = compact ? 16 : 26;
      const photoScale = compact ? 1.055 : 1.08;

      const updateScene = (scene: HTMLElement, covered: boolean, available: boolean) => {
        const inert = !available;
        if (scene.inert !== inert) {
          if (inert && scene.contains(document.activeElement)) {
            section.focus({ preventScroll: true });
          }
          scene.inert = inert;
        }
        scene.toggleAttribute('data-story-covered', covered);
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
        if (lockVisit && visit.contains(document.activeElement)) {
          section.focus({ preventScroll: true });
        }
        if (visit.inert !== lockVisit) visit.inert = lockVisit;

        chromatic.setStoryForestActive(progress >= forestToneAt);
      };

      const timeline = gsap.timeline({
        defaults: { ease: MOTION_EASE.breath },
        scrollTrigger: {
          trigger: reel,
          start: () => 'top ' + getComputedStyle(document.documentElement).scrollPaddingTop,
          end: 'bottom bottom',
          scrub: compact ? 0.25 : 0.4,
          invalidateOnRefresh: true,
        },
      });

      const trigger = timeline.scrollTrigger;

      timeline
        // Master progress tracker
        .to(playhead, { progress: 1, ease: 'none', duration: 1 }, 0)

        // Chapter 1 — Hands creating: organic lens depth & floating inset detail
        .to(portrait, { scale: photoScale, duration: handsDriftEnd }, 0.04)
        .to(detail, { y: compact ? -10 : -20, scale: 1.045, duration: handsDriftEnd }, 0.04)
        .to(handsCopy, { y: compact ? -10 : -18, duration: 0.22 }, 0.14);

      if (handsBotany) {
        timeline.to(handsBotany, { y: compact ? -6 : -12, rotation: -4, duration: 0.3 }, 0.06);
      }
      if (handsGlints.length) {
        timeline.fromTo(
          handsGlints,
          { strokeDashoffset: 24 },
          { strokeDashoffset: -76, ease: 'none', duration: workshopSettled },
          0,
        );
      }

      // Chapter 2 — Garden circle: measured arrival + serene breathing hold
      timeline
        .fromTo(workshop, { opacity: 0 }, { opacity: 1, duration: workshopDuration }, workshopStart)
        .fromTo(
          workshopFrame,
          { y: compact ? 20 : 34, scale: 0.965 },
          { y: 0, scale: 1, duration: workshopDuration },
          workshopStart,
        )
        .fromTo(activity, { scale: photoScale }, { scale: 1, duration: workshopDuration }, workshopStart)
        .to(
          activity,
          { scale: compact ? 1.016 : 1.024, ease: 'none', duration: workshopHoldEnd - workshopSettled },
          workshopSettled,
        )
        .fromTo(
          workshopCopy,
          { y: copyRise },
          { y: 0, ease: MOTION_EASE.editorial, duration: workshopDuration * 0.56 },
          workshopMidpoint,
        );

      if (workshopBotany) {
        timeline.fromTo(
          workshopBotany,
          { y: compact ? 8 : 14 },
          { y: 0, ease: MOTION_EASE.editorial, duration: workshopDuration * 0.6 },
          workshopMidpoint,
        );
      }
      if (workshopGlints.length) {
        timeline.fromTo(
          workshopGlints,
          { strokeDashoffset: 28 },
          { strokeDashoffset: -68, ease: 'none', duration: tableStart - workshopStart },
          workshopStart,
        );
      }

      // Chapter 3 — Warmth together: chromatic forest immersion + calm CTA arrival
      timeline
        .fromTo(
          table,
          { opacity: 0, scale: 0.972, y: compact ? 18 : 30 },
          { opacity: 1, scale: 1, y: 0, duration: tableDuration },
          tableStart,
        )
        .fromTo(group, { scale: photoScale }, { scale: 1, duration: tableDuration + 0.04 }, tableStart)
        .fromTo(
          tableCopy,
          { y: copyRise },
          { y: 0, ease: MOTION_EASE.editorial, duration: tableDuration * 0.55 },
          tableMidpoint,
        )
        .fromTo(
          visit,
          { y: compact ? 12 : 20, opacity: 0 },
          { y: 0, opacity: 1, ease: MOTION_EASE.editorial, duration: visitDuration },
          visitStart,
        );

      if (tableGlints.length) {
        timeline.fromTo(
          tableGlints,
          { strokeDashoffset: 24 },
          { strokeDashoffset: -78, ease: 'none', duration: 1 - tableStart },
          tableStart,
        );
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
