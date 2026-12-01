import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reducedMotion } from '../scripts/media';
import { setupScroll } from '../scripts/scroll';
import { gsap } from './gsap';
import { setupMotionLight } from './light';
import { revealSections } from './sections';
import { createStory } from './story';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
export function setupMotion(signal: AbortSignal) {
  const stopScroll = setupScroll(() => ScrollTrigger.update());
  const hero = document.querySelector<HTMLElement>('.opening-hero');
  const story = document.querySelector<HTMLElement>('[data-story]');
  const light = setupMotionLight(hero, story);
  const stopStory = story ? createStory(story, light.updateStory) : undefined;
  let stopReveals: (() => void) | undefined;

  const sync = () => {
    stopReveals?.();
    stopReveals = reducedMotion.matches ? undefined : revealSections();
  };

  reducedMotion.addEventListener('change', sync, { signal });
  signal.addEventListener('abort', () => {
    stopReveals?.();
    stopStory?.();
    light.dispose();
    stopScroll();
  }, { once: true });
  sync();
}
