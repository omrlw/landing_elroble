import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type Lenis from 'lenis';
import { finePointer, reducedMotion } from '../scripts/media';

export interface MotionRuntime {
  /** Tracks elements whose one-shot entrance has already settled across matchMedia re-evaluations. */
  readonly settled: WeakSet<Element>;
  /** Marks one or more elements as settled so breakpoint resizes never replay completed reveals. */
  markSettled(...elements: Array<Element | null | undefined>): void;
  /** Returns true if the element has already settled or sits above the current viewport. */
  isSettled(element: Element | null | undefined): boolean;
  /** Coalesces layout refreshes and lets active scrolling settle. */
  scheduleRefresh(delayMs?: number): void;
  /** Cancels active Lenis wheel inertia before native anchor / chapter jumps. */
  stopScrollInertia(): void;
  /** Tears down Lenis, ticker hooks, listeners, and pending refresh timers. */
  dispose(): void;
}

let pluginsRegistered = false;

function ensurePluginsRegistered() {
  if (pluginsRegistered) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  pluginsRegistered = true;
}

/**
 * Single authoritative runtime owning GSAP plugin registration, Lenis smooth
 * scrolling driven by GSAP's ticker (zero duplicate RAF loops), ScrollTrigger
 * synchronization, and coalesced layout refreshes.
 */
export function createMotionRuntime(signal: AbortSignal): MotionRuntime {
  ensurePluginsRegistered();

  const settled = new WeakSet<Element>();
  let lenis: Lenis | undefined;
  let tick: ((time: number) => void) | undefined;
  let loadingLenis = false;
  let refreshTimer = 0;
  let refreshFrame = 0;
  let disposed = false;

  const markSettled = (...elements: Array<Element | null | undefined>) => {
    for (const el of elements) {
      if (el) settled.add(el);
    }
  };

  const isSettled = (element: Element | null | undefined) => {
    if (!element) return true;
    return settled.has(element);
  };

  const canSmooth = () => finePointer.matches && !reducedMotion.matches;

  const destroyLenis = () => {
    if (tick) {
      gsap.ticker.remove(tick);
      tick = undefined;
    }
    if (lenis) {
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenis = undefined;
      // Restore GSAP's default lag smoothing once Lenis is no longer driving scroll.
      gsap.ticker.lagSmoothing(500, 33);
    }
  };

  const syncLenis = async () => {
    if (disposed || signal.aborted) return;
    if (!canSmooth()) {
      destroyLenis();
      return;
    }
    if (lenis || loadingLenis) return;

    loadingLenis = true;
    try {
      const { default: SmoothScroll } = await import('lenis');
      if (disposed || signal.aborted || !canSmooth() || lenis) return;

      lenis = new SmoothScroll({
        autoRaf: false,
        smoothWheel: true,
        lerp: 0.085,
        wheelMultiplier: 0.9,
        allowNestedScroll: true,
        respectReducedMotion: true,
      });

      lenis.on('scroll', ScrollTrigger.update);
      tick = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    } catch {
      // Native scrolling remains available if Lenis fails to load.
    } finally {
      loadingLenis = false;
    }
  };

  const stopScrollInertia = () => {
    if (!lenis?.isSmooth) return;
    lenis.stop();
    lenis.start();
  };

  const runRefresh = () => {
    refreshTimer = 0;
    refreshFrame = 0;
    if (disposed || signal.aborted) return;
    // A forced refresh writes the scroll position and can interrupt an active gesture.
    // Lenis already observes layout changes, and its manual resize resets the wheel target.
    ScrollTrigger.refresh(true);
  };

  const scheduleRefresh = (delayMs = 0) => {
    if (disposed || signal.aborted) return;
    window.clearTimeout(refreshTimer);
    cancelAnimationFrame(refreshFrame);
    if (delayMs > 0) {
      refreshTimer = window.setTimeout(() => {
        refreshFrame = requestAnimationFrame(runRefresh);
      }, delayMs);
    } else {
      refreshFrame = requestAnimationFrame(runRefresh);
    }
  };

  // Preserve native in-page anchor navigation cleanly without residual wheel inertia.
  window.addEventListener(
    'click',
    (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return;
      }
      if (event.target instanceof Element && event.target.closest('a[href^="#"]')) {
        stopScrollInertia();
      }
    },
    { signal },
  );

  window.addEventListener('popstate', stopScrollInertia, { signal });
  finePointer.addEventListener('change', () => void syncLenis(), { signal });
  reducedMotion.addEventListener('change', () => void syncLenis(), { signal });

  // Coordinate a single refresh once preloaded web fonts settle, preventing stale offsets.
  if (typeof document !== 'undefined' && 'fonts' in document) {
    void document.fonts.ready.then(() => {
      if (!disposed && !signal.aborted) scheduleRefresh();
    });
  }

  // Handle bfcache restoration gracefully.
  window.addEventListener(
    'pageshow',
    (event) => {
      if (event.persisted) scheduleRefresh();
    },
    { signal },
  );

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(refreshTimer);
    cancelAnimationFrame(refreshFrame);
    destroyLenis();
  };

  signal.addEventListener('abort', dispose, { once: true });
  void syncLenis();

  return {
    settled,
    markSettled,
    isSettled,
    scheduleRefresh,
    stopScrollInertia,
    dispose,
  };
}
