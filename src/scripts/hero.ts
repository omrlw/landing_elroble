import { playbackChangeEvent } from './autoplay';
import { phoneLayout, reducedMotion } from './media';

export function setupHero(hero: HTMLElement, header: HTMLElement, signal: AbortSignal) {
  const viewport = hero.querySelector<HTMLElement>('#hero-credentials');
  const track = viewport?.querySelector<HTMLElement>('.credentials-track');
  const playback = hero.querySelector<HTMLButtonElement>('[data-gallery-playback]');
  const promo = hero.querySelector<HTMLElement>('[data-first-visit]');
  if (viewport && track && playback) {
    const sync = () => {
      const paused = playback.hasAttribute('data-playback-paused');
      const loop = phoneLayout.matches && !paused && !reducedMotion.matches;
      const returningToManualScroll = viewport.hasAttribute('data-credentials-loop') && !loop;
      const transform = returningToManualScroll ? getComputedStyle(track).transform : 'none';
      viewport.toggleAttribute('data-credentials-loop', loop);
      promo?.toggleAttribute('data-visit-motion-paused', paused);
      if (phoneLayout.matches && !loop) viewport.tabIndex = 0;
      else viewport.removeAttribute('tabindex');
      if (transform !== 'none') viewport.scrollLeft = -new DOMMatrixReadOnly(transform).m41;
    };
    playback.addEventListener(playbackChangeEvent, sync, { signal });
    phoneLayout.addEventListener('change', sync, { signal });
    reducedMotion.addEventListener('change', sync, { signal });
    sync();
  }

  const origin = hero.querySelector<HTMLElement>('[data-first-visit-origin]');
  const dock = header.querySelector<HTMLElement>('[data-first-visit-dock]');
  const dismiss = promo?.querySelector<HTMLButtonElement>('.first-visit__dismiss');
  if (!origin || !dock || !promo || !dismiss) return;
  const storageKey = 'el-roble-first-visit-dismissed';
  try { promo.hidden = sessionStorage.getItem(storageKey) === 'true'; } catch { /* Optional storage. */ }
  if (promo.hidden) return;

  const events = new AbortController();
  let dockAt = 0;
  let placement: Animation | undefined;
  const place = (animate = false) => {
    const docked = window.scrollY >= dockAt;
    const compact = docked && phoneLayout.matches;
    const destination = compact ? dock : origin;
    if (promo.parentElement === destination && promo.hasAttribute('data-docked') === docked) return;
    const previous = animate && !reducedMotion.matches ? promo.getBoundingClientRect() : undefined;
    const focused = document.activeElement;
    placement?.cancel();
    promo.toggleAttribute('data-docked', docked);
    promo.toggleAttribute('data-header-dock', compact);
    if (promo.parentElement !== destination) {
      destination.append(promo);
      if (focused instanceof HTMLElement && promo.contains(focused)) focused.focus({ preventScroll: true });
    }
    if (!previous) return;

    const next = promo.getBoundingClientRect();
    const close = Math.abs(previous.top - next.top) < Math.max(previous.height, next.height);
    const styles = getComputedStyle(promo);
    placement = promo.animate([
      { transform: close ? `translate(${previous.right - next.right}px, ${previous.top - next.top}px) scale(${previous.width / next.width})` : 'translateY(6px)', opacity: close ? 1 : .83 },
      { transform: 'none', opacity: 1 },
    ], { duration: parseFloat(styles.getPropertyValue('--motion-panel')), easing: styles.getPropertyValue('--ease-entrance').trim() });
  };
  const measure = () => {
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    dockAt = origin.getBoundingClientRect().top + window.scrollY - offset - 24;
    place();
  };
  const resize = new ResizeObserver(measure);
  resize.observe(hero);
  phoneLayout.addEventListener('change', measure, { signal: events.signal });
  window.addEventListener('resize', measure, { passive: true, signal: events.signal });
  window.addEventListener('scroll', () => place(true), { passive: true, signal: events.signal });
  reducedMotion.addEventListener('change', () => placement?.cancel(), { signal: events.signal });
  const dispose = () => {
    events.abort();
    placement?.cancel();
    resize.disconnect();
  };
  signal.addEventListener('abort', () => {
    dispose();
    promo.removeAttribute('data-docked');
    promo.removeAttribute('data-header-dock');
    origin.append(promo);
  }, { once: true });
  dismiss.addEventListener('click', () => {
    try { sessionStorage.setItem(storageKey, 'true'); } catch { /* Optional storage. */ }
    if (promo.contains(document.activeElement)) {
      const target = promo.hasAttribute('data-docked')
        ? header.querySelector<HTMLElement>('.site-header__brand')
        : hero.querySelector<HTMLElement>('.opening-hero__discover');
      target?.focus({ preventScroll: true });
    }
    dispose();
    promo.inert = true;
    promo.hidden = true;
  }, { once: true, signal: events.signal });
  dismiss.hidden = false;
  measure();
}
