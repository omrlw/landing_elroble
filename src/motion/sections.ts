import { duration, ease, gsap, titleMask } from './gsap';

const seen = new WeakSet<HTMLElement>();
const companions = '[data-reveal="gallery-photo"], [data-reveal="portrait"], [data-reveal="program-photos"], [data-reveal="tour-photos"], [data-reveal="posters"]';
const scopeOf = (element: Element) => element.closest<HTMLElement>('[data-story-scene], section');

function animatePhotos(element: HTMLElement, compact: boolean, timeline: gsap.core.Timeline, at: number) {
  const photos = (selector: string, limit: number) => [...element.querySelectorAll<HTMLImageElement>(selector)]
    .filter((photo) => {
      if (!photo.complete || !photo.naturalWidth) return false;
      const { top, bottom, height } = photo.getBoundingClientRect();
      return height > 0 && top < window.innerHeight && bottom > 0;
    }).slice(0, limit);

  const mask = (photo: HTMLImageElement, horizontal: boolean, start: number) => {
    const radius = getComputedStyle(photo).borderRadius;
    const cut = compact ? '25%' : '34%';
    const edges = horizontal ? `0 ${cut} 0 0` : `0 0 ${cut} 0`;
    timeline.fromTo(photo, { clipPath: `inset(${edges} round ${radius})` }, {
      clipPath: `inset(0% 0% 0% 0% round ${radius})`, duration: duration.scene, ease: ease.dissolve,
    }, start);
  };

  switch (element.dataset.reveal) {
    case 'gallery-photo':
      photos(':is([data-photo-state="active"], [data-photo-scene]:first-child) [data-gallery-tile] img', 1)
        .forEach((photo) => mask(photo, true, at));
      break;
    case 'portrait':
      photos('[data-reveal-image]', 1).forEach((photo) => mask(photo, false, at));
      break;
    case 'program-photos': {
      const group = photos('.program-photo > img', compact ? 1 : 2);
      if (group.length) timeline.fromTo(group, { scale: 1.075, opacity: .62 }, {
        scale: 1, opacity: 1, duration: duration.scene, stagger: duration.beat / 2,
      }, at);
      break;
    }
    case 'tour-photos':
      photos('.tour-photo > img', 2).forEach((photo, index) => mask(photo, true, at + index * duration.beat / 2));
      break;
    case 'posters': {
      const cards = [...element.children].filter((card) => {
        const { top, bottom, height } = card.getBoundingClientRect();
        return height && top < window.innerHeight && bottom > 0;
      });
      if (cards.length) timeline.fromTo(cards, { y: compact ? 14 : 22, opacity: .48 }, {
        y: 0, opacity: 1, duration: duration.reveal, stagger: duration.beat / 3,
      }, at);
      break;
    }
  }
}

export function revealSections(compact: boolean) {
  const observed = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
  const scopes = new Map<HTMLElement, HTMLElement[]>();
  const titles = new Map<HTMLElement, HTMLElement>();

  for (const element of observed) {
    const scope = scopeOf(element);
    if (!scope) continue;
    const group = scopes.get(scope);
    if (group) group.push(element);
    else scopes.set(scope, [element]);
    const title = element.querySelector<HTMLElement>(':scope > :is(h2, h3)');
    if (title) titles.set(element, title);
  }

  const playing = new Map<HTMLElement, gsap.core.Timeline>();
  const events = new AbortController();
  const { signal } = events;
  let observer: IntersectionObserver | undefined;
  let viewport = '';
  let topEdge = 0;
  let resizeFrame = 0;

  const finish = (element: HTMLElement) => {
    playing.get(element)?.revert();
    playing.delete(element);
  };

  const settle = (element: HTMLElement) => {
    seen.add(element);
    element.removeAttribute('data-reveal-pending');
    observer?.unobserve(element);
    finish(element);
  };

  const handledByStory = (element: HTMLElement) => Boolean(
    element.closest('[data-story-cinema] .story__scene:is(.story__scene--workshop, .story__scene--table)'),
  );
  const reading = (scope: HTMLElement | null) => scope?.matches(':target, :focus-within') || scope?.closest('section:target');

  const enter = (element: HTMLElement, top: number) => {
    if (seen.has(element) || handledByStory(element)) return;
    settle(element);
    const scope = scopeOf(element);
    if (top < topEdge || reading(scope)) return;

    const timeline = gsap.timeline({ defaults: { ease: ease.settle }, onComplete: () => finish(element) });
    playing.set(element, timeline);
    const title = titles.get(element);
    if (title) {
      const quiet = element.dataset.reveal === 'quiet-heading';
      const shift = quiet ? (compact ? 18 : 25) : (compact ? 29 : 42);
      timeline.fromTo(title, { y: shift, clipPath: titleMask.closed }, {
        y: 0, clipPath: titleMask.open, duration: quiet ? duration.reveal : duration.title,
      }, 0);

      const support = [...element.querySelectorAll<HTMLElement>(':scope > :is(p, div:has(p))')]
        .filter((child) => child.getClientRects().length);
      if (support.length) timeline.fromTo(support, { y: compact ? 12 : 17, opacity: 0 }, {
        y: 0, opacity: 1, duration: duration.reveal,
      }, duration.beat * 1.5);

      const companion = scope && scopes.get(scope)?.find((target) => target.matches(companions) && !seen.has(target));
      if (companion) {
        const { top, height } = companion.getBoundingClientRect();
        const before = timeline.recent();
        if (height && top > innerHeight * .72 && top < innerHeight) {
          animatePhotos(companion, compact, timeline, duration.beat);
          if (timeline.recent() !== before) settle(companion);
        }
      }
    } else {
      animatePhotos(element, compact, timeline, 0);
    }
    if (!timeline.duration()) finish(element);
  };

  const observe = () => {
    resizeFrame = 0;
    const next = `${window.innerWidth}x${window.innerHeight}`;
    if (viewport === next) return;
    viewport = next;
    topEdge = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const margin = Math.round(window.innerHeight * .16);
    observer?.disconnect();
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.boundingClientRect.height) enter(entry.target as HTMLElement, entry.boundingClientRect.top);
      }
    }, { rootMargin: `-${topEdge}px 0px -${margin}px 0px` });

    for (const element of observed) {
      if (seen.has(element)) continue;
      if (handledByStory(element)) {
        element.removeAttribute('data-reveal-pending');
        continue;
      }
      const { top, height } = element.getBoundingClientRect();
      if (!height) continue;
      if (top < window.innerHeight || reading(scopeOf(element))) settle(element);
      else {
        if (titles.has(element)) element.setAttribute('data-reveal-pending', '');
        observer.observe(element);
      }
    }
  };

  const settleOnInteraction = (event: Event) => {
    if (!(event.target instanceof Element)) return;
    const scope = scopeOf(event.target);
    if (scope) scopes.get(scope)?.forEach(settle);
  };

  observe();
  window.addEventListener('resize', () => {
    if (!resizeFrame) resizeFrame = requestAnimationFrame(observe);
  }, { passive: true, signal });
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
