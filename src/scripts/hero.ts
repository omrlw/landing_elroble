import { playbackChangeEvent } from './autoplay';
import { phoneLayout, reducedMotion } from './media';

function motionMilliseconds(value: string): number {
  // The production CSS minifier can serialize milliseconds as seconds.
  const duration = value.trim();
  return parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000);
}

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
  const brand = header.querySelector<HTMLElement>('.site-header__brand');
  const logo = brand?.querySelector('img');
  const link = promo?.querySelector<HTMLAnchorElement>('.first-visit__link');
  const leaf = promo?.querySelector<HTMLElement>('.first-visit__leaf');
  const dismiss = promo?.querySelector<HTMLButtonElement>('.first-visit__dismiss');
  if (!origin || !dock || !promo || !link || !leaf || !dismiss) return;
  const storageKey = 'el-roble-first-visit-dismissed';
  try { promo.hidden = sessionStorage.getItem(storageKey) === 'true'; } catch { /* Optional storage. */ }
  if (promo.hidden) return;

  const events = new AbortController();
  const controls = [link, dismiss];
  let dockAt = 0;
  let frame = 0;
  let placement: Animation[] = [];
  const cancelPlacement = () => {
    for (const animation of placement) animation.cancel();
    placement = [];
  };

  const place = (animate = false) => {
    const docked = window.scrollY >= dockAt;
    const compact = docked && phoneLayout.matches;
    const destination = compact ? dock : origin;
    if (promo.parentElement === destination && promo.hasAttribute('data-docked') === docked) return;

    const moving = animate && !reducedMotion.matches;
    const previous = moving ? promo.getBoundingClientRect() : undefined;
    const mobileMove = moving && phoneLayout.matches;
    // Read the visible positions before cancelling so a scroll reversal can interrupt the move.
    const starts = mobileMove ? controls.map((control) => control.getBoundingClientRect()) : [];
    const logoWidth = mobileMove ? logo?.getBoundingClientRect().width : undefined;
    const leafOpacity = mobileMove ? getComputedStyle(leaf).opacity : undefined;
    const focused = document.activeElement;
    cancelPlacement();
    promo.toggleAttribute('data-docked', docked);
    promo.toggleAttribute('data-header-dock', compact);
    if (promo.parentElement !== destination) {
      destination.append(promo);
      if (focused instanceof HTMLElement && promo.contains(focused)) focused.focus({ preventScroll: true });
    }
    if (!previous) return;

    const styles = getComputedStyle(promo);
    const easing = styles.getPropertyValue('--ease-entrance').trim();
    if (mobileMove) {
      const duration = motionMilliseconds(styles.getPropertyValue('--motion-dock'));
      const ends = controls.map((control) => control.getBoundingClientRect());
      placement = controls.map((control, index) => {
        const before = starts[index];
        const after = ends[index];
        const x = before.left - after.left;
        const y = before.top - after.top;
        // A deep link or a fast fling can skip the dock altogether in a single frame.
        const nearby = Math.abs(y) < window.innerHeight * .45;
        return control.animate([
          nearby
            ? { transform: `translate(${x}px, ${y}px) scale(${before.width / after.width}, ${before.height / after.height})`, opacity: 1 }
            : { transform: 'translateY(.625rem)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ], { duration, easing });
      });
      placement.push(leaf.animate([{ opacity: leafOpacity }, { opacity: compact ? 0 : 1 }], { duration, easing }));

      // At narrow widths the logo also yields room to the docked badge.
      const nextLogoWidth = logo?.getBoundingClientRect().width;
      if (logo && logoWidth && nextLogoWidth && Math.abs(logoWidth - nextLogoWidth) > .5) {
        placement.push(logo.animate([
          { transformOrigin: 'left center', transform: `scale(${logoWidth / nextLogoWidth})` },
          { transformOrigin: 'left center', transform: 'none' },
        ], { duration, easing }));
      }
      return;
    }

    const next = promo.getBoundingClientRect();
    const close = Math.abs(previous.top - next.top) < Math.max(previous.height, next.height);
    placement = [promo.animate([
      { transform: close ? `translate(${previous.right - next.right}px, ${previous.top - next.top}px) scale(${previous.width / next.width})` : 'translateY(6px)', opacity: close ? 1 : .83 },
      { transform: 'none', opacity: 1 },
    ], { duration: motionMilliseconds(styles.getPropertyValue('--motion-panel')), easing })];
  };
  const onScroll = () => {
    if (!phoneLayout.matches) {
      place(true);
      return;
    }
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      place(true);
    });
  };
  const measure = () => {
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    dockAt = origin.getBoundingClientRect().top + window.scrollY - offset - 24;
  };
  const onResize = () => {
    measure();
    if (phoneLayout.matches) onScroll();
    else place();
  };
  const resize = new ResizeObserver(onResize);
  resize.observe(hero);
  phoneLayout.addEventListener('change', () => {
    cancelPlacement();
    measure();
    place();
  }, { signal: events.signal });
  window.addEventListener('resize', onResize, { passive: true, signal: events.signal });
  window.addEventListener('scroll', onScroll, { passive: true, signal: events.signal });
  reducedMotion.addEventListener('change', cancelPlacement, { signal: events.signal });
  const dispose = () => {
    events.abort();
    cancelAnimationFrame(frame);
    cancelPlacement();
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
        ? brand
        : hero.querySelector<HTMLElement>('.opening-hero__discover');
      target?.focus({ preventScroll: true });
    }
    dispose();
    promo.inert = true;
    promo.hidden = true;
  }, { once: true, signal: events.signal });
  dismiss.hidden = false;
  measure();
  place();
}
