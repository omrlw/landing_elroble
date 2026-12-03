import { setupAutoAdvance } from './autoplay';
import { reducedMotion } from './media';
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
  let fade: { previous: HTMLElement; animations: Animation[] } | undefined;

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
    scenes.forEach((scene, position) => {
      scene.setAttribute('aria-hidden', String(position !== index));
      scene.inert = position !== index;
    });
    scenes[index].dataset.photoState = 'active';
    pagination?.select(index);
    setCaption(index);
  };

  const clearRequest = () => {
    if (!request) return;
    const scene = scenes[request.index];
    if (scene.dataset.photoState === 'staged') delete scene.dataset.photoState;
    request.controller.abort();
    request = undefined;
    surface.removeAttribute('aria-busy');
  };

  const finishFade = () => {
    if (!fade) return;
    for (const animation of fade.animations) animation.cancel();
    if (request && scenes[request.index] === fade.previous) fade.previous.dataset.photoState = 'staged';
    else delete fade.previous.dataset.photoState;
    fade = undefined;
  };

  const show = (index: number, automatic: boolean) => {
    finishFade();
    const previous = scenes[selected];
    const incoming = scenes[index];
    setCurrent(index);
    if (reducedMotion.matches) {
      delete previous.dataset.photoState;
      return;
    }

    previous.dataset.photoState = 'leaving';
    // Day uses display: contents, so its grid tiles have their own boxes to fade.
    const tiles = [...incoming.querySelectorAll<HTMLElement>('[data-gallery-tile]')];
    const styles = getComputedStyle(incoming);
    const duration = parseFloat(styles.getPropertyValue(automatic ? '--motion-photo-auto' : '--motion-photo-manual'));
    const easing = styles.getPropertyValue('--ease-in-out').trim();
    const animations = (tiles.length ? tiles : [incoming]).map((target) =>
      target.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing }),
    );
    const current = fade = { previous, animations };
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (fade === current) finishFade();
    });
  };

  const select = async (index: number, stillPlaying?: () => boolean) => {
    clearRequest();
    // The checked radio and pagination describe the photo currently on screen.
    controls[selected].checked = true;
    if (index === selected || !scenes[index]) return;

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
    clearRequest();
    if (ready && stillPlaying?.() !== false) show(index, Boolean(stillPlaying));
  };

  const restart = setupAutoAdvance(surface, root, (stillPlaying) => {
    autoplayIndex = wrap(autoplayIndex + 1);
    return select(autoplayIndex, stillPlaying);
  }, signal, { prepare: () => warm(wrap(autoplayIndex + 1)) });

  const selectManually = (index: number) => {
    restart();
    autoplayIndex = selected;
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
  root.setAttribute('data-gallery-ready', '');
  signal.addEventListener('abort', () => {
    clearRequest();
    finishFade();
    delete scenes[selected].dataset.photoState;
    for (const scene of scenes) {
      scene.removeAttribute('aria-hidden');
      scene.inert = false;
    }
    for (const { copy, trigger, detail } of captions) {
      copy.removeAttribute('data-gallery-copy-current');
      trigger?.removeAttribute('aria-expanded');
      trigger?.removeAttribute('aria-disabled');
      if (detail) detail.inert = false;
    }
    root.removeAttribute('data-gallery-ready');
  }, { once: true });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) finishFade();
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
