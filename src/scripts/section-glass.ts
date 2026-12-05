import gsap from 'gsap';
import type { GlassCurveName } from '../config/glass-curves';
import { getHeaderOffset } from '../motion/foundations';
import { finePointer, forcedColors, reducedMotion } from './media';
import type { createSectionGlassRenderer } from './section-glass-renderer';

const settleDuration = 3.8;
const activationRatio = .12;

export function setupSectionGlass(signal: AbortSignal): (progress: number) => void {
  const targets = document.querySelectorAll<HTMLElement>('[data-section-glass]');
  if (signal.aborted || !targets.length) return () => {};

  const canvas = document.createElement('canvas');
  const visibility = new Map<HTMLElement, number>();
  let active: HTMLElement | undefined;
  let curve: GlassCurveName = 'story';
  let renderer: ReturnType<typeof createSectionGlassRenderer>;
  let loading = false;
  let unavailable = false;
  let ticking = false;
  let resized = true;
  let startedAt: number | undefined;
  let lastDraw = -Infinity;
  let storyProgress = 0;
  let drawnProgress = -1;

  const canRender = () => !signal.aborted && !document.hidden && !reducedMotion.matches && !forcedColors.matches;
  const stop = () => {
    if (!ticking) return;
    gsap.ticker.remove(tick);
    ticking = false;
  };

  function tick(now: number) {
    if (!active || !renderer || !canRender()) {
      stop();
      return;
    }

    const interval = finePointer.matches ? 1 / 30 : 1 / 24;
    if (now - lastDraw < interval - .001) return;
    const progress = curve === 'story' ? storyProgress : 0;
    if (resized) {
      const { clientWidth: width, clientHeight: height } = active;
      if (!width || !height) {
        stop();
        return;
      }
      renderer.resize(width, height, Math.min(devicePixelRatio, finePointer.matches ? 1.2 : 1), curve);
      resized = false;
    }

    startedAt ??= now;
    const elapsed = Math.min(1, (now - startedAt) / settleDuration);
    const phase = elapsed * (2 - elapsed);
    renderer.draw(phase, progress);
    lastDraw = now;
    drawnProgress = progress;
    if (!active.hasAttribute('data-glass-live')) active.setAttribute('data-glass-live', '');
    if (elapsed === 1) stop();
  }

  const wake = () => {
    if (ticking || !active || !renderer || !canRender()) return;
    ticking = true;
    gsap.ticker.add(tick);
  };

  const size = new ResizeObserver(() => {
    resized = true;
    wake();
  });

  const mount = (next: HTMLElement | undefined) => {
    if (active === next) return;
    stop();
    if (active) {
      size.unobserve(active);
      active.removeAttribute('data-glass-live');
    }
    active = next;
    if (!next) {
      canvas.remove();
      return;
    }

    curve = next.dataset.sectionGlass as GlassCurveName;
    startedAt = undefined;
    lastDraw = -Infinity;
    drawnProgress = -1;
    resized = true;
    next.append(canvas);
    size.observe(next);
    wake();
  };

  const load = async () => {
    if (loading || unavailable) return;
    loading = true;
    try {
      const { createSectionGlassRenderer } = await import('./section-glass-renderer');
      if (!canRender()) return;
      renderer = createSectionGlassRenderer(canvas);
      unavailable = !renderer;
    } catch {
      unavailable = true;
    } finally {
      loading = false;
    }
    if (renderer) sync();
  };

  function sync() {
    let next: HTMLElement | undefined;
    let best = 0;
    if (canRender()) {
      for (const [target, ratio] of visibility) {
        if (ratio < activationRatio) continue;
        const score = ratio + (target === active ? .13 : 0);
        if (score <= best) continue;
        next = target;
        best = score;
      }
    }

    if (next && !renderer) {
      void load();
      return;
    }
    mount(next);
  }

  let observer: IntersectionObserver | undefined;
  let headerOffset = -1;
  const observe = () => {
    const offset = Math.ceil(getHeaderOffset()) || 0;
    if (headerOffset === offset) return;
    headerOffset = offset;
    observer?.disconnect();
    visibility.clear();
    mount(undefined);
    // A curve covered by the sticky header cannot keep the shared canvas.
    observer = new IntersectionObserver((entries, source) => {
      if (source !== observer) return;
      for (const { target, intersectionRatio } of entries) {
        visibility.set(target as HTMLElement, intersectionRatio);
      }
      sync();
    }, { rootMargin: `-${offset}px 0px 0px`, threshold: [0, activationRatio, .4, .7, 1] });
    for (const target of targets) observer.observe(target);
  };
  observe();

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    renderer = undefined;
    unavailable = true;
    mount(undefined);
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    unavailable = false;
    sync();
  }, { signal });
  finePointer.addEventListener('change', () => {
    resized = true;
    wake();
  }, { signal });
  reducedMotion.addEventListener('change', sync, { signal });
  forcedColors.addEventListener('change', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  window.addEventListener('resize', observe, { passive: true, signal });
  signal.addEventListener('abort', () => {
    mount(undefined);
    observer?.disconnect();
    size.disconnect();
    renderer?.dispose();
  }, { once: true });

  return (progress) => {
    storyProgress = progress;
    if (curve === 'story' && Math.abs(progress - drawnProgress) > .0005) wake();
  };
}
