import type Lenis from 'lenis';
import { finePointer, reducedMotion } from './media';

export function setupScroll(signal: AbortSignal) {
  const canSmooth = () => finePointer.matches && !reducedMotion.matches;
  let lenis: Lenis | undefined;

  const stop = () => {
    lenis?.destroy();
    lenis = undefined;
  };

  const sync = async () => {
    if (!canSmooth()) {
      stop();
      return;
    }

    try {
      const { default: SmoothScroll } = await import('lenis');
      if (signal.aborted || !canSmooth() || lenis) return;
      lenis = new SmoothScroll({ autoRaf: true, allowNestedScroll: true });
    } catch {
      // Native scrolling is available if Lenis fails to load.
    }
  };

  const cancelInertia = () => {
    if (!lenis?.isSmooth) return;
    lenis.stop();
    lenis.start();
  };

  window.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) cancelInertia();
  }, { signal });
  window.addEventListener('popstate', cancelInertia, { signal });
  finePointer.addEventListener('change', sync, { signal });
  reducedMotion.addEventListener('change', sync, { signal });
  signal.addEventListener('abort', stop, { once: true });
  void sync();
}
