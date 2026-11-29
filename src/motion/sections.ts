import { duration, ease, gsap, titleMask } from './gsap';

const seen = new WeakSet<HTMLElement>();
const glass = '.liquid-glass, .gallery-pagination, .gallery-playback';
const emphasis = 'h2 em, h3 em, [data-motion-accent]';

function visibleParts(element: HTMLElement, selector: string) {
  return [...element.querySelectorAll<HTMLElement>(selector)].filter((part) =>
    part.closest('[data-reveal]') === element && part.getClientRects().length > 0,
  );
}

export function lightGlass(timeline: gsap.core.Timeline, elements: HTMLElement[], at: number, length = duration.glass) {
  const surfaces = elements.map((surface) => ({ surface, needsPosition: getComputedStyle(surface).position === 'static' }));
  const reflections = surfaces.map(({ surface, needsPosition }) => {
    const reflection = document.createElement('span');
    const light = document.createElement('span');
    reflection.className = 'glass-motion-reflection';
    reflection.setAttribute('aria-hidden', 'true');
    reflection.append(light);
    if (needsPosition) surface.setAttribute('data-glass-motion-host', '');
    surface.append(reflection);
    return { surface, reflection, light, needsPosition };
  });
  const targets = reflections.map(({ light }) => light);
  if (targets.length) {
    const stagger = length / 28;
    timeline.fromTo(targets, { xPercent: -20, opacity: 0 }, {
      xPercent: 4, opacity: .92, duration: length * .40, ease: ease.entrance, stagger,
    }, at).to(targets, {
      xPercent: 25, opacity: 0, duration: length * .60, ease: ease.dissolve, stagger,
    }, at + length * .40 + (targets.length - 1) * stagger);
  }
  return () => {
    for (const { surface, reflection, needsPosition } of reflections) {
      reflection.remove();
      if (needsPosition) surface.removeAttribute('data-glass-motion-host');
    }
  };
}

export function tintAccent(timeline: gsap.core.Timeline, elements: HTMLElement[], at: number, length = duration.card) {
  if (!elements.length) return;
  timeline.fromTo(elements, { '--type-tint': 0 }, {
    '--type-tint': 1, duration: length * .42, ease: ease.entrance,
  }, at).to(elements, { '--type-tint': 0, duration: length * .58, ease: ease.dissolve }, at + length * .42);
}

function buildEntrance(element: HTMLElement, title: HTMLElement | undefined, compact: boolean, timeline: gsap.core.Timeline, at: number) {
  const kind = element.dataset.reveal;
  const photo = kind === 'photo' || kind === 'gallery-photo';
  const badge = kind === 'badge';
  const length = photo ? duration.photo : duration.card;

  if (title) {
    timeline.fromTo(title, { y: compact ? 27 : 39, clipPath: titleMask.closed }, {
      y: 0, clipPath: titleMask.open, duration: duration.title,
    }, at);

    const support = visibleParts(element, ':scope > :is(p, div:has(p))');
    if (support.length) timeline.fromTo(support, { y: compact ? 15 : 22, opacity: .18 }, {
      y: 0, opacity: 1, duration: duration.card,
    }, at + duration.beat * 1.38);
  } else {
    timeline.fromTo(element, {
      y: badge ? 14 : compact ? (photo ? 28 : 22) : (photo ? 42 : 30),
      opacity: photo ? .27 : .39,
      scale: badge ? .83 : photo ? .966 : .978,
    }, { y: 0, scale: 1, opacity: 1, duration: length }, at);
  }

  const parts = visibleParts(element, '[data-motion-part], .pictogram-medallion').slice(0, 7);
  if (parts.length) timeline.fromTo(parts, {
    y: compact ? 10 : 13, opacity: .43, scale: .91,
  }, {
    y: 0, opacity: 1, scale: 1, duration: duration.card * .76, stagger: .082,
  }, at + duration.beat);

  const images = visibleParts(element, 'img[data-motion-image]').filter((image) =>
    image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
  );
  if (images.length) timeline.fromTo(images, { scale: 1.09 }, { scale: 1, duration: duration.photo }, at);

  // Material and emphasis start after the frame is in motion.
  const lenses = visibleParts(element, glass).slice(0, 5);
  if (element.matches(glass)) lenses.unshift(element);
  tintAccent(timeline, visibleParts(element, emphasis), at + duration.beat);
  return lightGlass(timeline, lenses, at + duration.beat);
}

const managedByStory = (element: HTMLElement) => Boolean(
  element.closest('[data-story-cinema] :is(.story__scene--workshop, .story__scene--table)'),
);

export function revealSections(compact: boolean) {
  const observed = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
  const titles = new Map<HTMLElement, HTMLElement>();
  for (const element of observed) {
    if (!element.dataset.reveal?.includes('heading') && !['trust', 'approach'].includes(element.dataset.reveal ?? '')) continue;
    const title = element.querySelector<HTMLElement>(':scope > :is(h2, h3)');
    if (title) titles.set(element, title);
  }

  const playing = new Map<HTMLElement, { timeline: gsap.core.Timeline; clear: () => void }>();
  const events = new AbortController();
  const { signal } = events;
  let observer: IntersectionObserver | undefined;
  let viewport = '';
  let topEdge = 0;
  let resizeFrame = 0;
  const isFragmentHeading = (element: HTMLElement) => titles.has(element) && element.closest(':target');

  const finish = (element: HTMLElement) => {
    const entrance = playing.get(element);
    playing.delete(element);
    entrance?.timeline.revert();
    entrance?.clear();
    element.removeAttribute('data-reveal-active');
    observer?.unobserve(element);
  };

  const settle = (element: HTMLElement) => {
    seen.add(element);
    element.removeAttribute('data-reveal-pending');
    finish(element);
  };

  const enter = (element: HTMLElement, top: number, at: number) => {
    if (seen.has(element) || managedByStory(element)) return;
    if (top < topEdge || element.matches(':focus-within') || isFragmentHeading(element)) {
      settle(element);
      return;
    }

    seen.add(element);
    element.removeAttribute('data-reveal-pending');
    element.setAttribute('data-reveal-active', '');
    const timeline = gsap.timeline({ defaults: { ease: ease.entrance }, onComplete: () => finish(element) });
    playing.set(element, { timeline, clear: buildEntrance(element, titles.get(element), compact, timeline, at) });
  };

  const observe = () => {
    resizeFrame = 0;
    if (signal.aborted) return;
    const next = `${innerWidth}x${innerHeight}`;
    if (viewport === next) return;
    viewport = next;
    topEdge = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    observer?.disconnect();
    observer = new IntersectionObserver((entries) => {
      if (signal.aborted) return;
      const offsets = new Map<Element | null, number>();
      for (const entry of entries) {
        const element = entry.target as HTMLElement;
        const rect = entry.boundingClientRect;
        if (playing.has(element) && !entry.isIntersecting && (rect.bottom <= topEdge || rect.top > innerHeight + 48)) {
          finish(element);
        }
        if (!entry.isIntersecting || seen.has(element) || managedByStory(element)) continue;
        const activation = Math.min(titles.has(element) ? 66 : 88, rect.height * .16);
        if (entry.intersectionRect.height < activation || entry.intersectionRatio < .08) continue;
        const group = element.parentElement;
        const order = offsets.get(group) ?? 0;
        enter(element, rect.top, Math.min(order, 4) * .105);
        offsets.set(group, order + 1);
      }
    }, { rootMargin: `-${topEdge}px 0px 0px 0px`, threshold: [.08, .16, .28] });

    for (const element of observed) {
      if (seen.has(element)) continue;
      if (managedByStory(element)) {
        element.removeAttribute('data-reveal-pending');
        continue;
      }
      const { top, bottom, height } = element.getBoundingClientRect();
      if (!height) {
        observer.observe(element);
        continue;
      }
      // Leave the introduction and already visible reading positions intact.
      if ((top < innerHeight - 48 && bottom > 0) || isFragmentHeading(element)) {
        settle(element);
      } else if (bottom > topEdge) {
        element.setAttribute('data-reveal-pending', titles.has(element) ? 'title' : 'surface');
        observer.observe(element);
      }
    }
  };

  const settleOnInteraction = (event: Event) => {
    if (!(event.target instanceof Element)) return;
    let element = event.target.closest<HTMLElement>('[data-reveal]');
    while (element) {
      settle(element);
      element = element.parentElement?.closest<HTMLElement>('[data-reveal]') ?? null;
    }
  };

  const settleFragment = () => {
    const target = document.querySelector(':target');
    if (!target) return;
    for (const element of observed) {
      if (!target.contains(element)) continue;
      const { top, bottom } = element.getBoundingClientRect();
      if (top < innerHeight && bottom > 0) settle(element);
    }
  };

  observe();
  settleFragment();
  window.addEventListener('resize', () => {
    if (!resizeFrame) resizeFrame = requestAnimationFrame(observe);
  }, { passive: true, signal });
  window.addEventListener('hashchange', settleFragment, { signal });
  document.addEventListener('focusin', settleOnInteraction, { signal });
  document.addEventListener('pointerdown', settleOnInteraction, { passive: true, signal });
  return () => {
    events.abort();
    cancelAnimationFrame(resizeFrame);
    observer?.disconnect();
    for (const element of observed) {
      element.removeAttribute('data-reveal-pending');
      finish(element);
    }
  };
}
