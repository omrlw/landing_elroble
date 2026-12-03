import { setupAutoAdvance } from './autoplay';
import { reducedMotion } from './media';
import { createPagination } from './pagination';

function addTrackDrag(track: HTMLElement, getStops: () => number[], signal: AbortSignal) {
  let press: { id: number; x: number; left: number; last: number; time: number; speed: number; dragging: boolean } | undefined;
  let suppressClick = false;

  track.setAttribute('data-drag-track', '');
  track.addEventListener('dragstart', (event) => event.preventDefault(), { signal });

  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || track.scrollWidth <= track.clientWidth) return;
    suppressClick = false;
    press = { id: event.pointerId, x: event.clientX, left: track.scrollLeft, last: event.clientX, time: event.timeStamp, speed: 0, dragging: false };
  }, { signal });

  track.addEventListener('pointermove', (event) => {
    if (!press || press.id !== event.pointerId) return;
    const distance = event.clientX - press.x;
    if (!press.dragging) {
      if (Math.abs(distance) < 7) return;
      press.dragging = true;
      track.setPointerCapture(event.pointerId);
      track.setAttribute('data-track-dragging', '');
    }

    const elapsed = Math.max(1, event.timeStamp - press.time);
    press.speed = (press.last - event.clientX) / elapsed;
    press.last = event.clientX;
    press.time = event.timeStamp;
    track.scrollLeft = press.left - distance;
  }, { signal });

  const finish = (event: PointerEvent) => {
    if (!press || press.id !== event.pointerId) return;
    const drag = press;
    press = undefined;
    if (!drag.dragging) return;

    suppressClick = true;
    const speed = event.type === 'pointerup' && event.timeStamp - drag.time < 90 ? drag.speed : 0;
    const inertia = reducedMotion.matches ? 0 : Math.max(-track.clientWidth * .55, Math.min(track.clientWidth * .55, speed * 150));
    const projected = track.scrollLeft + inertia;
    const stops = getStops();
    const stop = stops[nearestStop(stops, projected)];
    track.removeAttribute('data-track-dragging');
    track.scrollTo({ left: stop, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  };

  track.addEventListener('pointerup', finish, { signal });
  track.addEventListener('pointercancel', finish, { signal });
  track.addEventListener('lostpointercapture', finish, { signal });
  track.addEventListener('pointerleave', () => { if (!press?.dragging) press = undefined; }, { signal });
  track.addEventListener('click', (event) => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true, signal });
}

function snapPositions(slides: readonly HTMLElement[], end: number) {
  const start = slides[0]?.offsetLeft ?? 0;
  return [...new Set([0, ...slides.map((slide) => Math.max(0, Math.min(end, slide.offsetLeft - start))), end])];
}

function nearestStop(stops: readonly number[], left: number) {
  return stops.reduce((closest, stop, index) => Math.abs(stop - left) < Math.abs(stops[closest] - left) ? index : closest, 0);
}

interface TrackOptions {
  pageCount?: (slideCount: number) => number;
  readingTime?: number;
}

export function setupTrackGallery(root: HTMLElement, signal: AbortSignal, { pageCount, readingTime }: TrackOptions = {}) {
  const track = root.querySelector<HTMLElement>('[data-gallery-track]');
  const rail = root.querySelector<HTMLElement>('[data-gallery-pagination]');
  if (!track || track.children.length < 2 || !rail) return;
  const slides = [...track.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
  const buttons = [...rail.querySelectorAll<HTMLButtonElement>('[data-gallery-dot]')];
  const pagination = createPagination(rail, signal);
  let stops = [0];
  let pages = [0];
  let active = 0;
  let reflected = -1;
  let pending: { index: number; left: number } | undefined;
  let frame = 0;
  let direction = 1;

  const reflect = () => {
    frame = 0;
    const left = track.scrollLeft;
    if (pending && Math.abs(pending.left - left) < 2) pending = undefined;
    active = nearestStop(pages, left);
    if (active === reflected) return;
    reflected = active;
    buttons.forEach((button, index) => {
      if (pageCount) button.setAttribute('aria-pressed', String(index === active));
      else if (index === active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    pagination?.select(active);
  };

  const measure = () => {
    const end = Math.max(0, track.scrollWidth - track.clientWidth);
    stops = snapPositions(slides, end);
    const count = pageCount?.(slides.length) ?? buttons.length;
    pages = pageCount
      ? [...new Set(Array.from({ length: count }, (_, index) => stops[nearestStop(stops, index * end / Math.max(1, count - 1))]))]
      : stops.slice(0, count);
    pending = undefined;
    reflected = -1;
    buttons.forEach((button, index) => { button.hidden = index >= pages.length || end <= 1; });
    rail.hidden = pages.length < 2;
    reflect();
  };

  const goTo = (index: number) => {
    const left = pages[index];
    if (left === undefined) return;
    pending = { index, left };
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  };

  const restart = setupAutoAdvance(track, root, () => {
    if (pages.length < 2) return;
    if (active === 0) direction = 1;
    if (active === pages.length - 1) direction = -1;
    goTo(active + direction);
  }, signal, { delay: readingTime });

  const goManually = (index: number) => {
    restart();
    goTo(index);
  };
  buttons.forEach((button, index) => button.addEventListener('click', () => goManually(index), { signal }));
  track.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(reflect); }, { passive: true, signal });
  const interrupt = () => { pending = undefined; };
  track.addEventListener('pointerdown', interrupt, { signal });
  track.addEventListener('wheel', interrupt, { passive: true, signal });
  track.addEventListener('keydown', (event) => {
    if (event.target !== track || pages.length < 2) return;
    const current = pending?.index ?? active;
    const destinations: Record<string, number> = {
      ArrowLeft: Math.max(0, current - 1),
      ArrowRight: Math.min(pages.length - 1, current + 1),
      Home: 0,
      End: pages.length - 1,
    };
    const destination = destinations[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    goManually(destination);
  }, { signal });

  addTrackDrag(track, () => stops, signal);
  const resize = new ResizeObserver(measure);
  resize.observe(track);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && pending) track.scrollTo({ left: pending.left, behavior: 'instant' });
    measure();
  }, { signal });
  signal.addEventListener('abort', () => {
    resize.disconnect();
    cancelAnimationFrame(frame);
    track.removeAttribute('data-track-dragging');
    track.removeAttribute('data-drag-track');
  }, { once: true });
  measure();
}
