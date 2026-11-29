import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { phoneLayoutQuery } from '../scripts/media';
import { ease, gsap, titleMask } from './gsap';
import { lightGlass, tintAccent } from './sections';

const allowMotion = '(prefers-reduced-motion: no-preference)';
const cinema = '(min-width: 62rem) and (min-height: 42rem) and (orientation: landscape)';
const phoneCinema = `${phoneLayoutQuery} and (min-height: 44rem) and (orientation: portrait)`;

export const storyFrames = {
  garden: { start: .14, end: .40 },
  group: { start: .55, end: .83 },
};

export function createStory(section: HTMLElement, updateLight: (progress?: number) => void) {
  const reel = section.querySelector<HTMLElement>('[data-story-reel]');
  const scenes = [...section.querySelectorAll<HTMLElement>('[data-story-scene]')];
  const images = scenes.map((scene) => scene.querySelector<HTMLImageElement>('[data-story-image]'));
  const copies = scenes.map((scene) => scene.querySelector<HTMLElement>('[data-story-copy]'));
  const [hands, workshop, table] = scenes;
  const [portrait, activity, group] = images;
  const [openingCopy, workshopCopy, tableCopy] = copies;
  const workshopFrame = workshop?.querySelector<HTMLElement>('[data-story-frame]');
  const detail = section.querySelector<HTMLElement>('[data-story-detail]');
  const visit = section.querySelector<HTMLElement>('[data-story-visit]');
  const cues = [...section.querySelectorAll<HTMLElement>('[data-story-cue]')];

  if (!reel || !hands || !workshop || !table || !portrait || !activity || !group
    || !openingCopy || !workshopCopy || !tableCopy || !workshopFrame || !detail || !visit) return;
  const workshopTitle = workshopCopy.querySelector('h3');
  const workshopText = workshopCopy.querySelector('p');
  const tableTitle = tableCopy.querySelector('h3');
  if (!workshopTitle || !workshopText || !tableTitle) return;
  const lenses = (copy: HTMLElement) => [...copy.querySelectorAll<HTMLElement>('[data-story-lens], .liquid-glass--interactive')];
  const accents = (title: HTMLElement) => [...title.querySelectorAll<HTMLElement>('em')];

  const destinations = [workshop, table, visit];
  const chapterIds = destinations.map((destination) => destination.id);
  const chapterStops = [.45, .9, .94];
  const readChapter = (hash: string) => chapterIds.indexOf(hash.slice(1));
  const headerOffset = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  let firstSetup = true;
  let resumeFrame = 0;
  let resumeAt: HTMLElement | undefined;

  const media = gsap.matchMedia();
  media.add({ allowMotion, cinema, phoneCinema, phone: phoneLayoutQuery }, ({ conditions }) => {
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
    const initialCue = first ? readChapter(location.hash) : -1;
    resumeAt = undefined;
    // The stacked scenes need their photos as soon as the dissolve begins.
    const stagedImages = [activity, group, detail.querySelector('img')];
    if (conditions.phoneCinema) stagedImages.push(...section.querySelectorAll<HTMLImageElement>('[data-story-botanical]'));
    const loading = new Map<HTMLImageElement, HTMLImageElement['loading']>();
    for (const image of stagedImages) {
      if (!image) continue;
      loading.set(image, image.loading);
      image.loading = 'eager';
    }
    section.setAttribute('data-story-cinema', '');

    // Native fragment links land on the settled frames along the scroll track.
    cues.forEach((cue, index) => {
      cue.id = chapterIds[index];
      destinations[index].removeAttribute('id');
      cue.style.setProperty('--cue-progress', String(chapterStops[index]));
    });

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
        scrub: conditions.phoneCinema ? 0.48 : 0.64,
      },
    });
    const trigger = timeline.scrollTrigger;
    const { garden, group: tableFrameTime } = storyFrames;
    const titleStart = { y: compact ? 25 : 38, clipPath: titleMask.closed };
    const titleEnd = { y: 0, clipPath: titleMask.open, ease: ease.settle, duration: .10 };
    const cover = (scene: HTMLElement, covered: boolean) => {
      if (covered && scene.contains(document.activeElement)) section.focus({ preventScroll: true });
      scene.toggleAttribute('data-story-covered', covered);
    };

    const render = () => {
      const { progress } = playhead;
      cover(hands, progress >= garden.end);
      cover(workshop, progress < garden.start || progress >= tableFrameTime.end);
      cover(table, progress < tableFrameTime.start);
      const lockVisit = progress < .899;
      if (lockVisit && visit.contains(document.activeElement)) section.focus({ preventScroll: true });
      if (visit.inert !== lockVisit) visit.inert = lockVisit;
      updateLight(progress);
    };

    timeline
      .to(playhead, { progress: 1, ease: 'none', duration: 1 }, 0)
      .to(detail, { y: compact ? -6 : -12, scale: 1.03, duration: .18 }, .12)
      .to(portrait, { scale: compact ? 1.035 : 1.07, duration: .18 }, .12)
      .to(openingCopy, { y: compact ? -6 : -10, opacity: 0, duration: .12 }, .16)
      .fromTo(workshop, { opacity: 0 }, { opacity: 1, duration: garden.end - garden.start }, garden.start)
      .fromTo(workshopFrame, { y: compact ? 22 : 38, scale: .962 }, { y: 0, scale: 1, duration: .26 }, garden.start)
      .fromTo(activity, { scale: compact ? 1.065 : 1.10 }, { scale: 1, duration: .27 }, garden.start)
      .fromTo(workshopCopy, { opacity: 0 }, { opacity: 1, ease: ease.settle, duration: .06 }, .29)
      .fromTo(workshopTitle, { ...titleStart }, { ...titleEnd }, .30)
      .fromTo(workshopText, { y: compact ? 11 : 17, opacity: 0 }, { y: 0, opacity: 1, ease: ease.settle, duration: .06 }, .34)
      .to(workshopCopy, { y: compact ? -6 : -10, opacity: 0, duration: .07 }, .58)
      .fromTo(table, { opacity: 0, scale: .976, y: compact ? 13 : 21 }, {
        opacity: 1, scale: 1, y: 0, duration: tableFrameTime.end - tableFrameTime.start,
      }, tableFrameTime.start)
      .fromTo(group, { scale: compact ? 1.068 : 1.10 }, { scale: 1, duration: .34 }, tableFrameTime.start)
      .fromTo(tableCopy, { opacity: 0 }, { opacity: 1, ease: ease.settle, duration: .06 }, .73)
      .fromTo(tableTitle, { ...titleStart }, { ...titleEnd }, .74)
      .fromTo(visit, { y: compact ? 12 : 18, opacity: 0 }, { y: 0, opacity: 1, ease: ease.settle, duration: .06 }, .84)
      .eventCallback('onUpdate', render);
    tintAccent(timeline, accents(workshopTitle), .326, .105);
    tintAccent(timeline, accents(tableTitle), .766, .13);
    const clearReflections = [
      lightGlass(timeline, lenses(workshopCopy), .315, .12),
      lightGlass(timeline, lenses(tableCopy), .754, .14),
      lightGlass(timeline, lenses(visit), .864, .128),
    ];
    render();

    const jumpTo = (target: HTMLElement) => {
      target.scrollIntoView({ behavior: 'instant' });
      ScrollTrigger.update();
      trigger?.getTween()?.progress(1);
    };
    let focusFrame = 0;
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.detail !== 0 || event.button !== 0
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      const chapter = link ? readChapter(link.hash) : -1;
      if (chapter < 0) return;
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        if (location.hash !== link?.hash) return;
        jumpTo(cues[chapter]);
        destinations[chapter].focus({ preventScroll: true });
      });
    }, { signal: events.signal });

    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (initialCue >= 0) jumpTo(cues[initialCue]);
      else if (initialReader) {
        const chapter = destinations.indexOf(initialReader);
        jumpTo(cues[chapter] ?? section);
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(focusFrame);
      events.abort();
      clearReflections.forEach((clear) => clear());
      const y = window.scrollY;
      if (trigger && y >= trigger.start && y <= trigger.end) {
        // GSAP has reverted the playhead by the time matchMedia runs cleanup.
        const progress = (y - trigger.start) / (trigger.end - trigger.start);
        resumeAt = visit.contains(document.activeElement) ? visit
          : progress >= .76 ? table : progress >= .32 ? workshop : hands;
        resumeFrame = requestAnimationFrame(() => {
          resumeAt?.scrollIntoView({ behavior: 'instant' });
          resumeAt = undefined;
        });
      }
      for (const [image, value] of loading) image.loading = value;
      section.removeAttribute('data-story-cinema');
      for (const scene of scenes) scene.removeAttribute('data-story-covered');
      cues.forEach((cue, index) => {
        destinations[index].id = chapterIds[index];
        cue.removeAttribute('id');
        cue.style.removeProperty('--cue-progress');
      });
      visit.inert = false;
      updateLight();
    };
  });

  return () => {
    media.revert();
    cancelAnimationFrame(resumeFrame);
  };
}
