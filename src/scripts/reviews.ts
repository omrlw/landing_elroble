import gsap from 'gsap';
import { watchGalleryPlayback } from './autoplay';
import { finePointer, reducedMotion } from './media';

const DESKTOP_SPEED = 36;
const TOUCH_SPEED = 28;
const SPEED_DAMP = 6.2;
const INERTIA_DAMP = 4.6;
const NUDGE_DAMP = 7.4;

export function setupReviews(gallery: HTMLElement, signal: AbortSignal) {
  const viewport = gallery.querySelector<HTMLElement>('[data-review-viewport]');
  const rail = gallery.querySelector<HTMLElement>('[data-review-rail]');
  const primary = gallery.querySelector<HTMLElement>('[data-review-set="primary"]');
  if (!viewport || !rail || !primary) return;

  const cards = [...primary.querySelectorAll<HTMLElement>('.review-card')];
  if (!cards.length) return;
  let clone: HTMLElement | undefined;
  let nearViewport = false;
  let stops: number[] = [];
  let loopWidth = 0;
  let offset = 0;
  let speedFactor = 0;
  let inertia = 0;
  let playing = false;
  let lastTime = 0;
  let ticking = false;
  let pending: { index: number; distance: number } | undefined;
  let drag: {
    id: number;
    startX: number;
    startY: number;
    startOffset: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    dragging: boolean;
  } | undefined;

  const wrap = (value: number) => ((value % loopWidth) + loopWidth) % loopWidth;
  const loopDistance = (distance: number) => wrap(distance + loopWidth / 2) - loopWidth / 2;

  const nearest = (left: number) => stops.reduce((closest, stop, index) => {
    const distance = loopWidth ? loopDistance(left - stop) : left - stop;
    const best = loopWidth ? loopDistance(left - stops[closest]) : left - stops[closest];
    return Math.abs(distance) < Math.abs(best) ? index : closest;
  }, 0);

  const render = () => {
    offset = wrap(offset);
    rail.style.transform = `translate3d(${-offset.toFixed(2)}px, 0, 0)`;
  };

  const stopTicker = () => {
    if (!ticking) return;
    gsap.ticker.remove(tick);
    ticking = false;
  };

  const wake = () => {
    if (ticking || signal.aborted || !loopWidth || document.hidden) return;
    lastTime = gsap.ticker.time;
    ticking = true;
    gsap.ticker.add(tick);
  };

  const tick = (now: number) => {
    if (!loopWidth || document.hidden || drag?.dragging) {
      stopTicker();
      return;
    }

    const dt = Math.min(Math.max(now - lastTime, 0), .05);
    lastTime = now;
    if (dt === 0) return;

    const targetSpeed = playing && !pending ? 1 : 0;
    speedFactor += (targetSpeed - speedFactor) * (1 - Math.exp(-SPEED_DAMP * dt));
    if (!targetSpeed && speedFactor < .002) speedFactor = 0;

    const cruiseSpeed = finePointer.matches ? DESKTOP_SPEED : TOUCH_SPEED;
    const movement = cruiseSpeed * speedFactor * dt + inertia * dt;
    inertia *= Math.exp(-INERTIA_DAMP * dt);
    if (Math.abs(inertia) < 1) inertia = 0;

    if (pending) {
      const step = pending.distance * (1 - Math.exp(-NUDGE_DAMP * dt));
      pending.distance -= step;
      if (Math.abs(pending.distance) < .3) {
        offset = stops[pending.index];
        pending = undefined;
      } else {
        offset += step;
      }
      render();
    } else if (movement) {
      offset += movement;
      render();
    }

    if (!targetSpeed && !speedFactor && !inertia && !pending) stopTicker();
  };

  const goTo = (index: number) => {
    if (!loopWidth) {
      viewport.scrollTo({ left: stops[index], behavior: 'instant' });
      return;
    }

    speedFactor = 0;
    inertia = 0;
    pending = { index, distance: loopDistance(stops[index] - offset) };
    wake();
  };

  const measure = () => {
    const left = cards[0].offsetLeft;
    stops = cards.map((card) => card.offsetLeft - left);
    loopWidth = clone ? clone.offsetLeft - primary.offsetLeft : 0;
  };

  const syncMode = () => {
    const index = pending?.index ?? nearest(loopWidth ? offset : viewport.scrollLeft);
    pending = undefined;
    speedFactor = 0;
    inertia = 0;
    drag = undefined;
    viewport.removeAttribute('data-review-dragging');
    if (reducedMotion.matches || !nearViewport) {
      clone?.remove();
      clone = undefined;
    } else if (!clone) {
      clone = primary.cloneNode(true) as HTMLElement;
      clone.dataset.reviewSet = 'clone';
      clone.setAttribute('aria-hidden', 'true');
      for (const card of clone.querySelectorAll<HTMLElement>('.review-card')) {
        card.style.removeProperty('transform');
        card.style.removeProperty('opacity');
      }
      rail.append(clone);
    }
    gallery.toggleAttribute('data-review-loop-live', Boolean(clone));
    measure();

    if (loopWidth) {
      viewport.scrollLeft = 0;
      offset = stops[index];
      render();
      if (playing) wake();
    } else {
      stopTicker();
      rail.style.transform = '';
      goTo(index);
    }
  };

  viewport.addEventListener('keydown', (event) => {
    if (event.target !== viewport) return;
    const current = pending?.index ?? nearest(loopWidth ? offset : viewport.scrollLeft);
    let index: number;
    switch (event.key) {
      case 'ArrowLeft': index = current - 1; break;
      case 'ArrowRight': index = current + 1; break;
      case 'Home': index = 0; break;
      case 'End': index = cards.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const destination = loopWidth
      ? (index + cards.length) % cards.length
      : Math.max(0, Math.min(cards.length - 1, index));
    goTo(destination);
  }, { signal });

  viewport.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
  viewport.addEventListener('pointerdown', (event) => {
    if (!loopWidth || !event.isPrimary || event.button !== 0) return;
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: offset,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      dragging: false,
    };
  }, { signal });

  viewport.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.dragging) {
      if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) {
        drag = undefined;
        return;
      }
      if (Math.abs(dx) < 8) return;
      drag.dragging = true;
      drag.startOffset = offset;
      speedFactor = 0;
      inertia = 0;
      pending = undefined;
      viewport.setPointerCapture(event.pointerId);
      viewport.setAttribute('data-review-dragging', '');
    }

    const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
    const velocity = ((drag.lastX - event.clientX) / elapsed) * 1000;
    drag.velocity = drag.velocity * .55 + velocity * .45;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    offset = drag.startOffset - dx;
    render();
  }, { signal });

  const finishDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const gesture = drag;
    drag = undefined;
    if (!gesture.dragging) return;

    viewport.removeAttribute('data-review-dragging');
    const fresh = event.type === 'pointerup' && event.timeStamp - gesture.lastTime < 95;
    inertia = fresh ? Math.max(-1300, Math.min(1300, gesture.velocity)) : 0;
    wake();
  };

  viewport.addEventListener('pointerup', finishDrag, { signal });
  viewport.addEventListener('pointercancel', finishDrag, { signal });
  viewport.addEventListener('lostpointercapture', (event) => {
    if (event.target === viewport) finishDrag(event);
  }, { signal });
  viewport.addEventListener('pointerleave', () => {
    if (!drag?.dragging) drag = undefined;
  }, { signal });
  window.addEventListener('blur', () => {
    drag = undefined;
    viewport.removeAttribute('data-review-dragging');
    if (playing) wake();
  }, { signal });

  viewport.addEventListener('wheel', (event) => {
    if (!loopWidth || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    speedFactor = 0;
    inertia = 0;
    pending = undefined;
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? viewport.clientWidth
      : event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
    offset += event.deltaX * unit;
    render();
    if (playing) wake();
  }, { passive: false, signal });

  syncMode();
  const prepareLoop = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearViewport = true;
    prepareLoop.disconnect();
    syncMode();
  }, { rootMargin: '480px 0px' });
  prepareLoop.observe(gallery);

  const resize = new ResizeObserver(() => {
    const previousWidth = loopWidth;
    measure();
    if (loopWidth && previousWidth !== loopWidth) {
      offset = previousWidth ? offset * loopWidth / previousWidth : 0;
      if (pending) pending.distance = loopDistance(stops[pending.index] - offset);
      render();
    }
  });
  resize.observe(viewport);
  resize.observe(primary);

  watchGalleryPlayback(viewport, gallery, (active) => {
    playing = active;
    if (active) wake();
    else speedFactor = 0;
  }, signal, { pauseOnInteraction: false });
  document.addEventListener('visibilitychange', () => {
    if (pending || inertia) wake();
  }, { signal });
  reducedMotion.addEventListener('change', syncMode, { signal });
  signal.addEventListener('abort', () => {
    stopTicker();
    prepareLoop.disconnect();
    clone?.remove();
    resize.disconnect();
    gallery.removeAttribute('data-review-loop-live');
    viewport.removeAttribute('data-review-dragging');
    rail.style.transform = '';
  }, { once: true });
}
