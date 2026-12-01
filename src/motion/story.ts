import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { phoneLayoutQuery } from '../scripts/media';
import { ease, gsap } from './gsap';

const allowMotion = '(prefers-reduced-motion: no-preference)';
const cinema = '(min-width: 62rem) and (min-height: 42rem) and (orientation: landscape)';
const phoneCinema = `${phoneLayoutQuery} and (min-height: 44rem) and (orientation: portrait)`;

export const storyFrames = {
  garden: { start: .14, end: .38 },
  group: { start: .52, end: .80 },
};

export function createStory(section: HTMLElement, updateLight: (progress?: number) => void) {
  const reel = section.querySelector<HTMLElement>('[data-story-reel]');
  const scenes = [...section.querySelectorAll<HTMLElement>('[data-story-scene]')];
  const images = scenes.map((scene) => scene.querySelector<HTMLImageElement>('[data-story-image]'));
  const [hands, workshop, table] = scenes;
  const [portrait, activity, group] = images;
  const workshopFrame = workshop?.querySelector<HTMLElement>('[data-story-frame]');
  const workshopCopy = workshop?.querySelector<HTMLElement>('.story__copy');
  const tableCopy = table?.querySelector<HTMLElement>('.story__copy');
  const detail = section.querySelector<HTMLElement>('[data-story-detail]');
  const visit = section.querySelector<HTMLElement>('[data-story-visit]');
  const cues = [...section.querySelectorAll<HTMLElement>('[data-story-cue]')];

  if (!reel || !hands || !workshop || !table || !portrait || !activity || !group
    || !workshopFrame || !workshopCopy || !tableCopy || !detail || !visit || cues.length !== 3) return;

  const chapters = [
    { destination: workshop, cue: cues[0], stop: .45 },
    { destination: table, cue: cues[1], stop: .9 },
    { destination: visit, cue: cues[2], stop: .94 },
  ].map((chapter) => ({ ...chapter, id: chapter.destination.id }));
  const readChapter = () => chapters.find(({ id }) => `#${id}` === location.hash);
  const headerOffset = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  let firstSetup = true;
  let resumeFrame = 0;
  let resumeAt: HTMLElement | undefined;

  const media = gsap.matchMedia();
  media.add({ allowMotion, cinema, phoneCinema }, ({ conditions }) => {
    const first = firstSetup;
    firstSetup = false;
    if (!conditions?.allowMotion) return;

    if (!conditions.cinema && !conditions.phoneCinema) return;

    cancelAnimationFrame(resumeFrame);
    let initialReader = resumeAt;
    if (!first && !initialReader) {
      const boundary = headerOffset() + 2;
      initialReader = visit.contains(document.activeElement) ? visit : [...scenes].reverse().find((scene) => {
        const { top, bottom } = scene.getBoundingClientRect();
        return top <= boundary && boundary < bottom;
      });
    }
    const initialChapter = first ? readChapter() : undefined;
    resumeAt = undefined;
    section.setAttribute('data-story-cinema', '');
    // The stacked frames can enter before native lazy loading detects the next chapter.
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const image of section.querySelectorAll('img')) {
        if (image.getClientRects().length) image.loading = 'eager';
      }
      preload.disconnect();
    }, { rootMargin: '720px 0px' });
    preload.observe(reel);

    // Native fragment links land on the settled frames along the scroll track.
    for (const { cue, destination, id, stop } of chapters) {
      cue.id = id;
      destination.removeAttribute('id');
      cue.style.setProperty('--cue-progress', String(stop));
    }

    visit.inert = true;

    const events = new AbortController();
    const compact = conditions.phoneCinema;
    const playhead = { progress: 0 };
    const timeline = gsap.timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: {
        trigger: reel,
        start: () => 'top ' + getComputedStyle(document.documentElement).scrollPaddingTop,
        end: 'bottom bottom',
        scrub: compact ? .12 : .18,
      },
    });
    const trigger = timeline.scrollTrigger;
    const { garden, group: tableFrameTime } = storyFrames;
    const gardenDuration = garden.end - garden.start;
    const tableDuration = tableFrameTime.end - tableFrameTime.start;
    const gardenMidpoint = (garden.start + garden.end) / 2;
    const tableMidpoint = (tableFrameTime.start + tableFrameTime.end) / 2;
    const visitStart = tableFrameTime.end - .04;
    const visitDuration = .10;
    const copyRise = compact ? 16 : 24;
    const photoScale = compact ? 1.055 : 1.08;
    const updateScene = (scene: HTMLElement, covered: boolean, available: boolean) => {
      const inert = !available;
      if (scene.inert !== inert) {
        if (inert && scene.contains(document.activeElement)) section.focus({ preventScroll: true });
        scene.inert = inert;
      }
      scene.toggleAttribute('data-story-covered', covered);
    };

    const render = () => {
      const { progress } = playhead;
      updateScene(hands, progress >= garden.end, progress < gardenMidpoint);
      updateScene(workshop, progress < garden.start || progress >= tableFrameTime.end,
        progress >= gardenMidpoint && progress < tableMidpoint);
      updateScene(table, progress < tableFrameTime.start, progress >= tableMidpoint);
      const lockVisit = progress < visitStart + visitDuration;
      if (lockVisit && visit.contains(document.activeElement)) section.focus({ preventScroll: true });
      if (visit.inert !== lockVisit) visit.inert = lockVisit;
      updateLight(progress);
    };

    timeline
      .to(playhead, { progress: 1, ease: 'none', duration: 1 }, 0)
      .to(detail, { y: compact ? -8 : -14, scale: 1.035, duration: garden.end - .10 }, .10)
      .to(portrait, { scale: photoScale, duration: garden.end - .10 }, .10)
      .fromTo(workshop, { opacity: 0 }, { opacity: 1, duration: gardenDuration }, garden.start)
      .fromTo(workshopFrame, { y: compact ? 18 : 32, scale: .97 }, { y: 0, scale: 1, duration: gardenDuration }, garden.start)
      .fromTo(activity, { scale: photoScale }, { scale: 1, duration: gardenDuration }, garden.start)
      .fromTo(workshopCopy, { y: copyRise }, { y: 0, ease: ease.settle, duration: gardenDuration / 2 }, gardenMidpoint)
      .fromTo(table, { opacity: 0, scale: .978, y: compact ? 15 : 26 }, {
        opacity: 1, scale: 1, y: 0, duration: tableDuration,
      }, tableFrameTime.start)
      .fromTo(group, { scale: photoScale }, { scale: 1, duration: tableDuration }, tableFrameTime.start)
      .fromTo(tableCopy, { y: copyRise }, { y: 0, ease: ease.settle, duration: tableDuration / 2 }, tableMidpoint)
      .fromTo(visit, { y: compact ? 12 : 20, opacity: 0 }, { y: 0, opacity: 1, ease: ease.settle, duration: visitDuration }, visitStart)
      .eventCallback('onUpdate', render);
    render();

    const jumpTo = (target: HTMLElement) => {
      target.scrollIntoView({ behavior: 'instant' });
      ScrollTrigger.update();
      trigger?.getTween()?.progress(1);
    };
    window.addEventListener('hashchange', () => {
      const chapter = readChapter();
      if (!chapter) return;
      jumpTo(chapter.cue);
      chapter.destination.focus({ preventScroll: true });
    }, { signal: events.signal });

    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (initialChapter) jumpTo(initialChapter.cue);
      else if (initialReader) {
        const chapter = chapters.find(({ destination }) => destination === initialReader);
        jumpTo(chapter?.cue ?? section);
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      events.abort();
      preload.disconnect();
      const y = window.scrollY;
      if (trigger && y >= trigger.start && y <= trigger.end) {
        // GSAP has reverted the playhead by the time matchMedia runs cleanup.
        const progress = (y - trigger.start) / (trigger.end - trigger.start);
        resumeAt = visit.contains(document.activeElement) ? visit
          : progress >= tableMidpoint ? table : progress >= gardenMidpoint ? workshop : hands;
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
      updateLight();
    };
  });

  return () => {
    media.revert();
    cancelAnimationFrame(resumeFrame);
  };
}
