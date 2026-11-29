import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setupScroll } from '../scripts/scroll';
import { phoneLayoutQuery, reducedMotion } from '../scripts/media';
import { gsap } from './gsap';
import { setupMotionLight } from './light';
import { revealSections } from './sections';
import { createStory } from './story';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
const stopScroll = setupScroll(() => ScrollTrigger.update());

const hero = document.querySelector<HTMLElement>('.opening-hero');
const story = document.querySelector<HTMLElement>('[data-story]');
const light = setupMotionLight(hero, story);
const stopStory = story ? createStory(story, light.updateStory) : undefined;
const compact = matchMedia(phoneLayoutQuery);
const events = new AbortController();
let stopReveals: (() => void) | undefined;
let frame = 0;

function syncMotion() {
  frame = 0;
  stopReveals?.();
  stopReveals = reducedMotion.matches ? undefined : revealSections(compact.matches);
}

const queries = [reducedMotion, compact];
function scheduleMotion() {
  if (!frame) frame = requestAnimationFrame(syncMotion);
}
for (const query of queries) query.addEventListener('change', scheduleMotion, { signal: events.signal });
syncMotion();

const dispose = () => {
  events.abort();
  cancelAnimationFrame(frame);
  stopReveals?.();
  stopStory?.();
  light.dispose();
  stopScroll();
};

window.addEventListener('pagehide', (event) => {
  if (!event.persisted) dispose();
}, { signal: events.signal });
if (import.meta.hot) import.meta.hot.dispose(dispose);
