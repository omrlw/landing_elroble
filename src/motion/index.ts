import { reducedMotion, storyDesktopQuery, storyPhoneQuery } from '../scripts/media';

export function setupMotion(signal: AbortSignal) {
  const story = document.querySelector<HTMLElement>('[data-story]');
  if (!story) return;

  const cinema = matchMedia(storyDesktopQuery + ', ' + storyPhoneQuery);
  const allowed = () => cinema.matches && !reducedMotion.matches;
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting || !allowed()) return;
    requested = true;
    observer.disconnect();

    try {
      const { createStory } = await import('./story');
      if (!signal.aborted) stop = createStory(story);
    } catch {
      // The scenes stay in document flow if the enhancement fails to load.
    }
  }, { rootMargin: '1000px 0px' });
  let stop: (() => void) | undefined;
  let requested = false;

  const sync = () => {
    if (requested) return;
    if (allowed()) observer.observe(story);
    else observer.disconnect();
  };

  cinema.addEventListener('change', sync, { signal });
  reducedMotion.addEventListener('change', sync, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    stop?.();
  }, { once: true });
  sync();
}
