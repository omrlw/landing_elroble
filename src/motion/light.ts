import { setupAmbientLight } from '../scripts/ambient-light';
import { setupHeroLight } from '../scripts/hero-light';
import { gsap } from './gsap';
import { storyFrames } from './story';

function handoff(progress: number, start = 0, end = 1) {
  const value = Math.max(0, Math.min(1, (progress - start) / (end - start)));
  return value * value * (3 - 2 * value);
}

function scene(section: HTMLElement | null, gain: number) {
  return { section, arc: section?.querySelector<HTMLElement>('[data-ambient-light]'), gain, top: Infinity, progress: 0 };
}

export function setupMotionLight(hero: HTMLElement | null, story: HTMLElement | null) {
  const canvas = hero?.querySelector<HTMLCanvasElement>('.opening-hero__light');
  const waves = canvas?.parentElement;
  const opening = hero && canvas && waves ? setupHeroLight(canvas, waves, hero) : undefined;
  const trust = scene(document.querySelector<HTMLElement>('[data-trust]'), .85);
  const storyEdge = scene(story, .85);
  const day = scene(document.getElementById('centro-de-dia'), .8);
  const community = scene(document.getElementById('comunidad'), .6);
  const footer = scene(document.getElementById('contacto'), .5);
  const closingArc = document.querySelector<HTMLElement>('.closing > [data-ambient-light]');
  const interiors = [
    day,
    scene(document.getElementById('enfoque'), .65),
    scene(document.getElementById('programa'), .7),
    scene(document.getElementById('recorrido'), .75),
    scene(document.getElementById('testimonios'), .5),
    scene(document.getElementById('preguntas'), .45),
    community,
  ];
  const edges = [trust, storyEdge, ...interiors, footer];
  const hands = storyEdge.arc;
  const [, garden, group] = story?.querySelectorAll<HTMLElement>('[data-ambient-light]') ?? [];
  const ambient = setupAmbientLight();
  const events = new AbortController();

  let enabled = false;
  let storyProgress: number | undefined;
  let position = window.scrollY;
  let height = window.innerHeight;
  let footerStart = 0;
  let geometryChanged = true;
  let frame = 0;

  function renderStory() {
    const gardenIn = storyProgress === undefined ? 0 : handoff(storyProgress, storyFrames.garden.start, storyFrames.garden.end);
    const groupIn = storyProgress === undefined ? 0 : handoff(storyProgress, storyFrames.group.start, storyFrames.group.end);
    ambient.setGain(hands, (.65 + (storyEdge.gain - .65) * storyEdge.progress) * (1 - gardenIn));
    ambient.setGain(garden, .8 * (storyProgress === undefined ? 1 : gardenIn) * (1 - groupIn));
    ambient.setGain(group, .55 * (storyProgress === undefined ? 1 : groupIn) * (1 - .2 * day.progress));
  }

  function render() {
    const overlap = height * .28;
    for (const edge of edges) edge.progress = handoff((position + height * .7 - edge.top) / overlap);
    const closing = handoff((position - footerStart) / overlap);
    opening?.setGain(1 - trust.progress);
    ambient.setGain(trust.arc, trust.progress * (trust.gain - .3 * storyEdge.progress));
    renderStory();

    interiors.forEach((current, index) => {
      const next = interiors[index + 1]?.progress ?? closing;
      ambient.setGain(current.arc, current.gain * current.progress * (1 - .45 * next));
    });
    ambient.setGain(closingArc, footer.gain * community.progress * (1 - .6 * closing));
  }

  function schedule() {
    if (!enabled || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const next = window.scrollY;
      const delta = next - position;
      position = next;
      if (geometryChanged) {
        height = window.innerHeight;
        for (const edge of edges) {
          edge.top = edge.section ? edge.section.getBoundingClientRect().top + position : Infinity;
        }
        const lastScroll = document.documentElement.scrollHeight - height;
        footerStart = Math.min(footer.top - height * .7, lastScroll - height * .28);
        geometryChanged = false;
      }
      render();
      if (delta) {
        opening?.scroll(delta);
        ambient.scroll(delta);
      }
    });
  }

  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    enabled = true;
    const sizes = new AbortController();
    const measure = () => {
      geometryChanged = true;
      schedule();
    };
    // Measure scene edges after reflow, including FAQ disclosures and a change of Story mode.
    const resize = new ResizeObserver(measure);
    if (hero) resize.observe(hero);
    for (const { section } of edges) if (section) resize.observe(section);
    window.addEventListener('resize', measure, { passive: true, signal: sizes.signal });
    measure();

    return () => {
      enabled = false;
      cancelAnimationFrame(frame);
      frame = 0;
      sizes.abort();
      resize.disconnect();
      opening?.setGain(1);
      for (const arc of [trust.arc, ...interiors.map(({ arc }) => arc), hands, garden, group, closingArc]) {
        ambient.setGain(arc, 1);
      }
    };
  });

  window.addEventListener('scroll', schedule, { passive: true, signal: events.signal });

  return {
    updateStory(progress?: number) {
      storyProgress = progress;
      schedule();
    },
    dispose() {
      events.abort();
      media.revert();
      opening?.dispose();
      ambient.dispose();
    },
  };
}
