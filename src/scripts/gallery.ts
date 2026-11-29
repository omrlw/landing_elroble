import { createPagination } from './pagination';
import { setupAutoAdvance } from './autoplay';
import { phoneLayoutQuery, reducedMotion } from './media';
import { duration, ease, gsap } from '../motion/gsap';

function gallerySignal() {
  const events = new AbortController();
  const dispose = () => events.abort();
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) dispose();
  }, { signal: events.signal });
  if (import.meta.hot) import.meta.hot.dispose(dispose);
  return events.signal;
}

function decodePhotos(images: HTMLImageElement[]) {
  if (!images.length) return false;
  return new Promise<boolean>((resolve) => {
    const timeout = window.setTimeout(() => resolve(false), 8500);
    void Promise.all(images.map((image) => image.decode())).then(
      () => resolve(true),
      () => resolve(false),
    ).finally(() => clearTimeout(timeout));
  });
}

export function setupRadioGallery(root: HTMLElement, onSelect?: (index: number) => void) {
  const surface = root.matches('[data-swipe-gallery]') ? root : root.querySelector<HTMLElement>('[data-swipe-gallery]');
  if (!surface) return;
  const controls = [...root.querySelectorAll<HTMLInputElement>('[data-gallery-control]')];
  const scenes = [...surface.querySelectorAll<HTMLElement>('[data-photo-scene]')];
  if (controls.length < 2 || scenes.length !== controls.length) return;
  const signal = gallerySignal();

  const copies = [...root.querySelectorAll<HTMLElement>('.gallery-single__copy')];
  const phone = copies.length === scenes.length ? matchMedia(phoneLayoutQuery) : undefined;
  const showCopy = (current: number) => {
    copies.forEach((copy, index) => copy.toggleAttribute('data-gallery-copy-current', index === current));
  };
  const pagination = createPagination(root.querySelector<HTMLElement>('[data-gallery-pagination]'), signal);
  let selected = Math.max(0, controls.findIndex((control) => control.checked));
  let requested = selected;
  let nextAutomatic = selected;
  let version = 0;
  let staged: HTMLElement | undefined;
  let transition: { timeline: gsap.core.Timeline; finished: Promise<void>; finish: () => void } | undefined;
  let gesture: { id: number; x: number; y: number; dragging: boolean } | undefined;

  const photos = scenes.map((scene) => [...scene.querySelectorAll('img')]);
  const wrap = (index: number) => (index + scenes.length) % scenes.length;
  const warmNeighbors = () => {
    const previous = photos[wrap(selected - 1)];
    const next = photos[wrap(selected + 1)];
    // Each scene uses the same photo slots. Only warm slots shown at this width.
    photos[selected].forEach((image, index) => {
      if (!image.getClientRects().length) return;
      if (previous[index]) previous[index].loading = 'eager';
      if (next[index]) next[index].loading = 'eager';
    });
  };

  const setCurrent = (index: number) => {
    selected = index;
    nextAutomatic = index;
    controls[index].checked = true;
    for (const [position, scene] of scenes.entries()) scene.setAttribute('aria-hidden', String(position !== index));
    scenes[index].dataset.photoState = 'active';
    pagination?.select(index);
    onSelect?.(index);
  };

  async function select(index: number, stillPlaying?: () => boolean) {
    const currentRequest = ++version;
    requested = index;
    if (staged) delete staged.dataset.photoState;
    staged = undefined;
    if (index === selected) {
      controls[selected].checked = true;
      return;
    }

    const scene = scenes[index];
    if (scene.dataset.photoState !== 'leaving') {
      scene.dataset.photoState = 'staged';
      staged = scene;
    }
    const images = photos[index].filter((image) => image.getClientRects().length);
    for (const image of images) image.loading = 'eager';
    const ready = await decodePhotos(images);
    if (currentRequest !== version) return;

    // A new selection shortens the active dissolve without jumping between frames.
    if (transition && ready && stillPlaying?.() !== false) {
      if (!stillPlaying) transition.timeline.timeScale(2.5);
      await transition.finished;
    }
    if (currentRequest !== version) return;
    if (!ready || stillPlaying?.() === false) {
      if (staged) delete staged.dataset.photoState;
      staged = undefined;
      requested = selected;
      controls[selected].checked = true;
      return;
    }

    staged = undefined;
    const previous = scenes[selected];
    const outgoingCopy = phone?.matches ? copies[selected] : undefined;
    setCurrent(index);
    warmNeighbors();
    if (reducedMotion.matches) {
      delete previous.dataset.photoState;
      showCopy(index);
      return;
    }
    if (!outgoingCopy) showCopy(index);
    previous.dataset.photoState = 'leaving';

    let complete!: () => void;
    const finished = new Promise<void>((resolve) => { complete = resolve; });
    const finish = () => {
      delete previous.dataset.photoState;
      showCopy(index);
      timeline.revert();
      transition = undefined;
      complete();
    };
    const timeline = gsap.timeline({ onComplete: finish });
    const tiles = [...scene.querySelectorAll<HTMLElement>('[data-gallery-tile]')]
      .filter((tile) => tile.getClientRects().length);
    const length = stillPlaying ? duration.photoAuto : duration.photoManual;
    const layers = tiles.length ? tiles : [scene];

    layers.forEach((layer, position) => {
      const offset = Math.min(position * .045, .135);
      timeline.fromTo(layer, { opacity: 0 }, {
        opacity: 1, duration: length - offset, ease: 'sine.inOut',
      }, offset);
    });
    timeline.fromTo(images[0], { scale: 1.03 }, { scale: 1, duration: length, ease: ease.settle }, 0);
    if (outgoingCopy) {
      // Replace the caption when the incoming photo reaches half opacity.
      const midpoint = length / 2;
      timeline.to(outgoingCopy, { opacity: 0, duration: midpoint, ease: 'sine.in' }, 0)
        .call(() => showCopy(index), [], midpoint);
    }
    transition = { timeline, finished, finish };
  }

  const restart = setupAutoAdvance(surface, root, (stillPlaying) => {
    nextAutomatic = wrap(nextAutomatic + 1);
    return select(nextAutomatic, stillPlaying);
  }, signal);
  const selectManually = (index: number) => {
    if (signal.aborted) return;
    restart();
    void select(index);
  };

  controls.forEach((control, index) => {
    control.addEventListener('change', () => selectManually(index), { signal });
    control.addEventListener('focus', warmNeighbors, { signal });
  });
  surface.addEventListener('pointerenter', warmNeighbors, { signal });
  surface.addEventListener('dragstart', (event) => event.preventDefault(), { signal });

  surface.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('a, button, label, input')) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
    warmNeighbors();
  }, { signal });

  surface.addEventListener('pointermove', (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;

    if (!gesture.dragging) {
      if (Math.abs(y) > 10 && Math.abs(y) >= Math.abs(x)) { gesture = undefined; return; }
      if (Math.abs(x) < 10) return;
      gesture.dragging = true;
      surface.setPointerCapture(event.pointerId);
      surface.setAttribute('data-scene-dragging', '');
    }

    if (!reducedMotion.matches) {
      const offset = Math.max(-24, Math.min(24, x * .22));
      surface.style.setProperty('--scene-displacement', `${offset}px`);
    }
  }, { signal });

  const clearGesture = () => {
    gesture = undefined;
    surface.removeAttribute('data-scene-dragging');
    surface.style.removeProperty('--scene-displacement');
  };
  surface.addEventListener('pointerup', (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const distance = event.clientX - gesture.x;
    const direction = distance < 0 ? 1 : -1;
    const advance = gesture.dragging && Math.abs(distance) >= 35;
    clearGesture();
    if (advance) selectManually(wrap(requested + direction));
  }, { signal });
  surface.addEventListener('pointercancel', clearGesture, { signal });
  surface.addEventListener('lostpointercapture', (event) => { if (event.target === surface) clearGesture(); }, { signal });
  surface.addEventListener('pointerleave', () => { if (!gesture?.dragging) clearGesture(); }, { signal });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      clearGesture();
      transition?.finish();
    }
  }, { signal });

  setCurrent(selected);
  showCopy(selected);
  root.setAttribute('data-gallery-ready', '');
  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    const leading = photos[selected][0];
    if (leading && !leading.complete) leading.addEventListener('load', warmNeighbors, { once: true, signal });
    else warmNeighbors();
    preload.disconnect();
  }, { rootMargin: '160px' });
  preload.observe(surface);
  signal.addEventListener('abort', () => {
    preload.disconnect();
    version++;
    if (staged) delete staged.dataset.photoState;
    transition?.finish();
    clearGesture();
  }, { once: true });
  return selectManually;
}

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
    const stop = getStops().reduce((best, left) => Math.abs(left - projected) < Math.abs(best - projected) ? left : best);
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
  playbackArea: HTMLElement;
  pageCount?: () => number;
  readingTime?: number;
}

export function setupSnapTrack(track: HTMLElement, buttons: HTMLButtonElement[], { playbackArea, pageCount, readingTime }: TrackOptions) {
  const signal = gallerySignal();
  const slides = [...track.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
  const rail = buttons[0]?.parentElement ?? null;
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
    const count = pageCount?.() ?? buttons.length;
    pages = pageCount
      ? [...new Set(Array.from({ length: count }, (_, index) => stops[nearestStop(stops, index * end / Math.max(1, count - 1))]))]
      : stops.slice(0, count);
    pending = undefined;
    reflected = -1;
    buttons.forEach((button, index) => { button.hidden = index >= pages.length || end <= 1; });
    if (rail) rail.hidden = end <= 1;
    reflect();
  };

  const goTo = (index: number) => {
    const left = pages[index];
    pending = { index, left };
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  };

  const restart = setupAutoAdvance(track, playbackArea, () => {
    if (pages.length < 2) return;
    if (active === 0) direction = 1;
    if (active === pages.length - 1) direction = -1;
    goTo(active + direction);
  }, signal, readingTime);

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
  }, { once: true });
  measure();
}
