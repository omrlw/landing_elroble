import { duration, ease, gsap } from '../motion/gsap';
import { setupAutoAdvance } from './autoplay';
import { phoneLayout, reducedMotion } from './media';
import { createPagination } from './pagination';

function decodeImage(image: HTMLImageElement, signal: AbortSignal) {
  return new Promise<boolean>((resolve) => {
    const finish = (ready: boolean) => {
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
      resolve(ready);
    };
    const cancel = () => finish(false);
    const timeout = window.setTimeout(cancel, 8000);
    signal.addEventListener('abort', cancel, { once: true });
    void image.decode().then(() => finish(true), () => finish(image.complete && image.naturalWidth > 0));
  });
}

interface PhotoRequest {
  index: number;
  controller: AbortController;
}

export function setupPhotoGallery(root: HTMLElement, signal: AbortSignal) {
  const surface = root.matches('[data-swipe-gallery]') ? root : root.querySelector<HTMLElement>('[data-swipe-gallery]');
  const controls = [...root.querySelectorAll<HTMLInputElement>('[data-gallery-control]')];
  const scenes = [...root.querySelectorAll<HTMLElement>('[data-photo-scene]')];
  if (!surface || controls.length < 2 || scenes.length !== controls.length) return;

  const captions = [...root.querySelectorAll<HTMLElement>('[data-gallery-caption]')].map((copy) => ({
    copy,
    trigger: copy.querySelector<HTMLButtonElement>('[data-gallery-select]'),
    detail: copy.querySelector<HTMLElement>('.gallery-detail'),
  }));
  const pagination = createPagination(root.querySelector<HTMLElement>('[data-gallery-pagination]'), signal);
  const photos = scenes.map((scene) => [...scene.querySelectorAll('img')]);

  let selected = Math.max(0, controls.findIndex((control) => control.checked));
  let autoplayIndex = selected;
  let request: PhotoRequest | undefined;
  let transition: { finished: Promise<void>; finish: () => void } | undefined;

  const wrap = (index: number) => (index + scenes.length) % scenes.length;

  const warm = (index: number) => {
    photos[selected].forEach((image, slot) => {
      const neighbor = photos[index][slot];
      if (neighbor && image.getClientRects().length) neighbor.loading = 'eager';
    });
  };
  const warmNeighbors = () => {
    warm(wrap(selected - 1));
    warm(wrap(selected + 1));
  };

  const setCaption = (index: number) => {
    captions.forEach(({ copy, trigger, detail }, position) => {
      const current = position === index;
      copy.toggleAttribute('data-gallery-copy-current', current);
      if (trigger) {
        trigger.setAttribute('aria-expanded', String(current));
        trigger.setAttribute('aria-disabled', String(current));
        if (detail) detail.inert = !current;
      }
    });
  };

  const setCurrent = (index: number) => {
    selected = index;
    autoplayIndex = index;
    controls[index].checked = true;
    scenes.forEach((scene, position) => scene.setAttribute('aria-hidden', String(position !== index)));
    scenes[index].dataset.photoState = 'active';
    pagination?.select(index);
  };

  const clearRequest = () => {
    if (!request) return;
    const scene = scenes[request.index];
    if (scene.dataset.photoState === 'staged') delete scene.dataset.photoState;
    request.controller.abort();
    request = undefined;
    surface.removeAttribute('aria-busy');
  };

  const dissolve = (previous: HTMLElement, incoming: HTMLElement, index: number, image: HTMLImageElement, automatic: boolean) => {
    const previousCaption = phoneLayout.matches ? captions[selected]?.copy : undefined;
    const caption = previousCaption && captions[index]?.copy;
    setCurrent(index);
    if (reducedMotion.matches) {
      delete previous.dataset.photoState;
      setCaption(index);
      return;
    }

    previous.dataset.photoState = 'leaving';
    if (!caption) setCaption(index);
    const length = automatic ? duration.photoAuto : duration.photoManual;
    const layers = [...incoming.querySelectorAll<HTMLElement>('[data-gallery-tile]')]
      .filter((tile) => tile.getClientRects().length > 0);
    const targets = layers.length ? layers : [incoming];
    let resolve!: () => void;
    const finished = new Promise<void>((done) => { resolve = done; });
    const finish = () => {
      transition = undefined;
      delete previous.dataset.photoState;
      timeline.revert();
      setCaption(index);
      resolve();
    };
    const timeline = gsap.timeline({ onComplete: finish });
    const stagger = Math.min(.035, length / (Math.max(1, targets.length - 1) * 4));
    timeline.fromTo(targets, { opacity: 0 }, {
      opacity: 1,
      duration: length - (targets.length - 1) * stagger,
      ease: ease.dissolve,
      stagger,
    }, 0);
    timeline.fromTo(image, { scale: 1.055 }, { scale: 1, duration: length, ease: ease.settle }, 0);
    if (caption && previousCaption) {
      const change = length * .45;
      timeline
        .to(previousCaption, { opacity: .72, duration: change, ease: ease.dissolve }, 0)
        .call(() => setCaption(index), [], change)
        .fromTo(caption, { opacity: .85 }, {
          opacity: 1, duration: length - change, ease: ease.settle, immediateRender: false,
        }, change);
    }
    transition = { finished, finish };
  };

  const select = async (index: number, stillPlaying?: () => boolean) => {
    clearRequest();
    // The checked radio and pagination describe the photo currently on screen.
    controls[selected].checked = true;
    if (index === selected) return;

    const controller = new AbortController();
    const current = request = { index, controller };
    const scene = scenes[index];
    if (scene.dataset.photoState !== 'leaving') scene.dataset.photoState = 'staged';
    const visiblePhotos = photos[index].filter((image) => image.getClientRects().length > 0);
    const primary = visiblePhotos[0];
    if (!primary) {
      clearRequest();
      return;
    }

    for (const image of visiblePhotos) image.loading = 'eager';
    if (!stillPlaying) primary.fetchPriority = 'auto';
    if (!primary.complete) surface.setAttribute('aria-busy', 'true');
    // Secondary tiles can load in place without blocking the lead photo.
    const ready = await decodeImage(primary, controller.signal);
    if (request !== current) return;
    if (ready && transition) await transition.finished;
    if (request !== current) return;
    if (!ready || stillPlaying?.() === false) {
      clearRequest();
      return;
    }

    request = undefined;
    surface.removeAttribute('aria-busy');
    dissolve(scenes[selected], scene, index, primary, Boolean(stillPlaying));
  };

  const restart = setupAutoAdvance(surface, root, (stillPlaying) => {
    autoplayIndex = wrap(autoplayIndex + 1);
    return select(autoplayIndex, stillPlaying);
  }, signal, { prepare: () => warm(wrap(autoplayIndex + 1)) });

  const selectManually = (index: number) => {
    restart();
    void select(index);
  };

  controls.forEach((control, index) => {
    control.addEventListener('change', () => selectManually(index), { signal });
    control.addEventListener('focus', warmNeighbors, { signal });
  });
  for (const trigger of root.querySelectorAll<HTMLButtonElement>('[data-gallery-select]')) {
    trigger.addEventListener('click', () => selectManually(Number(trigger.dataset.gallerySelect)), { signal });
  }
  attachSwipe(surface, (direction) => selectManually(wrap((request?.index ?? selected) + direction)), warmNeighbors, signal);

  setCurrent(selected);
  setCaption(selected);
  root.setAttribute('data-gallery-ready', '');
  signal.addEventListener('abort', () => {
    clearRequest();
    transition?.finish();
    delete scenes[selected].dataset.photoState;
    scenes.forEach((scene) => scene.removeAttribute('aria-hidden'));
    root.removeAttribute('data-gallery-ready');
  }, { once: true });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) transition?.finish();
  }, { signal });
}

function attachSwipe(
  surface: HTMLElement,
  select: (direction: number) => void,
  warmNeighbors: () => void,
  signal: AbortSignal,
) {
  let gesture: { id: number; x: number; y: number; dragging: boolean } | undefined;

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
    if (advance) select(direction);
  }, { signal });
  surface.addEventListener('pointercancel', clearGesture, { signal });
  surface.addEventListener('lostpointercapture', (event) => { if (event.target === surface) clearGesture(); }, { signal });
  surface.addEventListener('pointerleave', () => { if (!gesture?.dragging) clearGesture(); }, { signal });
  reducedMotion.addEventListener('change', clearGesture, { signal });
  signal.addEventListener('abort', clearGesture, { once: true });
}
