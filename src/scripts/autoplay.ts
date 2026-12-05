import { reducedMotion } from './media';

export const playbackChangeEvent = 'galleryplaybackchange';

export function watchGalleryPlayback(
  surface: HTMLElement,
  area: HTMLElement,
  update: (playing: boolean) => void,
  signal: AbortSignal,
  { pauseOnInteraction = true }: { pauseOnInteraction?: boolean } = {},
) {
  const button = area.querySelector<HTMLButtonElement>('[data-gallery-playback]');
  if (!button) return;
  const subject = button.dataset.playbackSubject ?? 'carrusel';

  let enabled = true;
  let visible = false;
  let hovering = false;
  let pointer: number | undefined;
  let playing = false;

  const isInteracting = () => {
    const focused = document.activeElement;
    const usingKeyboard = focused !== area && focused !== button && area.contains(focused) && focused?.matches(':focus-visible');
    return hovering || pointer !== undefined || usingKeyboard || area.querySelector('dialog:is(:popover-open, [open])') !== null;
  };

  const sync = () => {
    if (signal.aborted) return;
    const next = enabled && visible && !reducedMotion.matches && !document.hidden
      && (!pauseOnInteraction || !isInteracting());
    if (next === playing) return;
    playing = next;
    update(playing);
  };

  const reflect = () => {
    button.hidden = reducedMotion.matches;
    button.setAttribute('aria-label', `${enabled ? 'Pausar' : 'Reproducir'} ${subject}`);
    button.toggleAttribute('data-playback-paused', !enabled);
    button.dispatchEvent(new Event(playbackChangeEvent));
    sync();
  };

  button.addEventListener('click', () => {
    enabled = !enabled;
    reflect();
  }, { signal });
  if (pauseOnInteraction) {
    area.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || hovering) return;
      hovering = true;
      sync();
    }, { signal });
    area.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch') return;
      hovering = false;
      sync();
    }, { signal });
    area.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary) return;
      pointer = event.pointerId;
      sync();
    }, { signal });
    const release = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      pointer = undefined;
      sync();
    };
    window.addEventListener('pointerup', release, { signal });
    window.addEventListener('pointercancel', release, { signal });
    window.addEventListener('blur', () => {
      pointer = undefined;
      hovering = false;
      sync();
    }, { signal });
    area.addEventListener('focusin', sync, { signal });
    area.addEventListener('focusout', () => queueMicrotask(sync), { signal });
    for (const dialog of area.querySelectorAll('dialog')) {
      dialog.addEventListener('toggle', sync, { signal });
      dialog.addEventListener('close', sync, { signal });
    }
  }
  document.addEventListener('visibilitychange', sync, { signal });
  reducedMotion.addEventListener('change', reflect, { signal });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .25;
    sync();
  }, { threshold: .25, rootMargin: '-72px 0px 0px' });
  observer.observe(surface);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  reflect();
}

export function setupAutoAdvance(
  surface: HTMLElement,
  area: HTMLElement,
  advance: (stillPlaying: () => boolean) => void | Promise<void>,
  signal: AbortSignal,
  { delay = 7500, prepare }: { delay?: number; prepare?: () => void } = {},
) {
  let playing = false;
  let advancing = false;
  let timer = 0;
  let preparation = 0;
  let revision = 0;

  const restart = () => {
    const version = ++revision;
    clearTimeout(timer);
    clearTimeout(preparation);
    if (signal.aborted || !playing || advancing) return;
    if (prepare) preparation = window.setTimeout(prepare, Math.max(0, delay - 3000));
    timer = window.setTimeout(async () => {
      advancing = true;
      try {
        await advance(() => playing && version === revision);
      } finally {
        advancing = false;
        restart();
      }
    }, delay);
  };

  watchGalleryPlayback(surface, area, (active) => {
    playing = active;
    restart();
  }, signal);
  signal.addEventListener('abort', restart, { once: true });
  return restart;
}
