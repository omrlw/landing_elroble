import type Lenis from 'lenis';
import { gsap } from '../motion/gsap';
import { finePointerQuery } from './media';

export function setupScroll(onScroll: () => void) {
  const smooth = matchMedia(`(prefers-reduced-motion: no-preference) and ${finePointerQuery}`);
  const listeners = new AbortController();
  const { signal } = listeners;
  let lenis: Lenis | undefined;
  const tick = (time: number) => lenis?.raf(time * 1000);

  const stop = () => {
    if (!lenis) return;
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = undefined;
    gsap.ticker.lagSmoothing(500, 33);
  };

  const sync = async () => {
    if (!smooth.matches) {
      stop();
      return;
    }

    try {
      const { default: Lenis } = await import('lenis');
      if (signal.aborted || !smooth.matches || lenis) return;
      lenis = new Lenis({ autoRaf: false, allowNestedScroll: true });
      lenis.on('scroll', onScroll);
      gsap.ticker.lagSmoothing(0);
      // Advance the scroll position before GSAP renders the dependent timelines.
      gsap.ticker.add(tick, false, true);
    } catch {
      // The page can still scroll natively if Lenis fails to load.
    }
  };
  smooth.addEventListener('change', sync, { signal });
  void sync();

  window.addEventListener('click', (event) => {
    if (!lenis?.isSmooth || event.defaultPrevented || event.button !== 0) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!(event.target instanceof Element) || !event.target.closest('a[href^="#"]')) return;

    // Let the browser follow the fragment with its usual focus and history behavior.
    lenis.stop();
    lenis.start();
  }, { signal });

  return () => {
    listeners.abort();
    stop();
  };
}
