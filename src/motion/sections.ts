import { phoneLayout } from '../scripts/media';
import { duration, ease, gsap, titleMask } from './gsap';

const revealed = new WeakSet<HTMLElement>();
const profiles = {
  heading: { distance: [17, 26], opacity: .34, length: duration.title },
  card: { distance: [18, 25], opacity: .44, length: duration.card },
  photo: { distance: [22, 30], opacity: .4, length: duration.photo },
} as const;
type RevealKind = keyof typeof profiles;

function canReveal(element: HTMLElement, rect: DOMRectReadOnly) {
  return rect.width > 0 && rect.height > 0 && !element.closest('[data-story-cinema]');
}

function createEntrance(element: HTMLElement, kind: RevealKind, distanceFactor: number, complete: () => void) {
  const { distance, opacity, length } = profiles[kind];
  const y = distance[phoneLayout.matches ? 0 : 1] * distanceFactor;
  const fromOpacity = 1 - (1 - opacity) * distanceFactor;
  const timeline = gsap.timeline({ paused: true, defaults: { ease: ease.entrance }, onComplete: complete });

  const title = kind === 'heading' ? element.querySelector<HTMLElement>(':scope > :is(h2, h3)') : null;
  const mask = kind === 'heading' && distanceFactor === 1;
  timeline.fromTo(title ?? element, { y, opacity: fromOpacity, ...(mask && { clipPath: titleMask.start }) }, {
    y: 0,
    opacity: 1,
    duration: length,
    ...(mask && { clipPath: titleMask.end }),
  }, 0);

  if (title) {
    const copy = [...element.querySelectorAll<HTMLElement>(':scope > p, :scope > div > p')]
      .filter((paragraph) => paragraph.getClientRects().length > 0 && paragraph.closest('[data-reveal]') === element);
    if (copy.length) timeline.fromTo(copy, { y: y * .55, opacity: Math.max(.54, fromOpacity) }, {
      y: 0,
      opacity: 1,
      duration: duration.card,
    }, .085);
  }

  const image = element.matches('[data-reveal-image]') ? element : element.querySelector('[data-reveal-image]');
  if (image) timeline.fromTo(image, { scale: 1 + .065 * distanceFactor }, {
    scale: 1,
    duration: duration.photo,
  }, 0);

  const details = [...element.querySelectorAll<HTMLElement>('[data-reveal-detail], .pictogram-medallion')]
    .filter((detail) => detail.closest('[data-reveal]') === element && detail.getClientRects().length > 0);
  if (details.length) timeline.fromTo(details.slice(0, 3), { y: 8 * distanceFactor, opacity: .66 }, {
    y: 0,
    opacity: 1,
    stagger: .04,
    duration: duration.card * .8,
  }, .075);

  return timeline;
}

export function revealSections() {
  const active = new Map<HTMLElement, gsap.core.Timeline>();
  const events = new AbortController();
  const { signal } = events;

  function finish(element: HTMLElement) {
    const animation = active.get(element);
    active.delete(element);
    animation?.revert();
    element.removeAttribute('data-reveal-playing');
  }

  function getEntrance(element: HTMLElement, factor: number) {
    let animation = active.get(element);
    if (!animation) {
      const kind = element.dataset.reveal as RevealKind;
      if (!profiles[kind]) return;
      animation = createEntrance(element, kind, factor, () => finish(element));
      active.set(element, animation);
    }
    return animation;
  }

  const prepare = new IntersectionObserver((entries) => {
    if (signal.aborted) return;
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      const element = target as HTMLElement;
      if (revealed.has(element)) continue;
      if (!isIntersecting) {
        finish(element);
      } else if (rect.top >= document.documentElement.clientHeight && canReveal(element, rect)
        && !element.matches(':target, :focus-within')) {
        getEntrance(element, 1);
      }
    }
  }, { rootMargin: '0px 0px 168px' });

  const enter = new IntersectionObserver((entries) => {
    if (signal.aborted) return;
    const positions = new Map<HTMLElement | null, number>();
    const edge = document.documentElement.clientHeight;
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      const element = target as HTMLElement;
      if (!isIntersecting || revealed.has(element) || !canReveal(element, rect)) continue;
      settleObservation(element);
      if (element.matches(':target, :focus-within')) {
        finish(element);
        continue;
      }

      // A fast scroll can cross both margins between frames. Give the visible
      // element an entrance too, with a lighter start and no waiting in line.
      const alreadyInside = rect.top < edge - 40;
      const animation = getEntrance(element, alreadyInside ? .66 : 1);
      if (!animation) continue;
      const parent = element.parentElement;
      const position = positions.get(parent) ?? 0;
      const delay = alreadyInside ? 0 : Math.min(position, 2) * .055;
      positions.set(parent, position + 1);
      element.setAttribute('data-reveal-playing', '');
      animation.delay(delay).restart(true);
    }
  }, { rootMargin: '0px 0px 22px' });

  function settleObservation(element: HTMLElement) {
    revealed.add(element);
    prepare.unobserve(element);
    enter.unobserve(element);
  }

  const edge = document.documentElement.clientHeight;
  const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
  const visibleInitially = [...elements].filter((element) => {
    const rect = element.getBoundingClientRect();
    return canReveal(element, rect) && rect.top < edge - 50 && rect.bottom > 0
      && rect.left < document.documentElement.clientWidth && rect.right > 0;
  });
  for (const element of visibleInitially) revealed.add(element);
  for (const element of elements) {
    if (revealed.has(element)) continue;
    prepare.observe(element);
    enter.observe(element);
  }

  document.addEventListener('focusin', ({ target }) => {
    if (!(target instanceof Element)) return;
    for (const element of active.keys()) {
      if (!element.contains(target)) continue;
      settleObservation(element);
      finish(element);
    }
  }, { signal });

  return () => {
    events.abort();
    prepare.disconnect();
    enter.disconnect();
    for (const element of active.keys()) finish(element);
  };
}
