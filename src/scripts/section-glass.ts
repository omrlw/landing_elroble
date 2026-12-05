import gsap from 'gsap';
import type { GlassCurveName } from '../config/glass-curves';
import { getHeaderOffset } from '../motion/foundations';
import { finePointer, forcedColors, reducedMotion } from './media';
import type { createSectionGlassRenderer } from './section-glass-renderer';

type RendererFactory = typeof createSectionGlassRenderer;

interface Surface {
  canvas: HTMLCanvasElement;
  renderer?: ReturnType<RendererFactory>;
  target?: HTMLElement;
  curve?: GlassCurveName;
  inStory?: boolean;
  unavailable: boolean;
  resized: boolean;
}

const activationRatio = .12;
const cycleSeconds = 9;

export function setupSectionGlass(signal: AbortSignal): (progress: number) => void {
  const targets = [...document.querySelectorAll<HTMLElement>('[data-section-glass]')];
  if (signal.aborted || !targets.length) return () => {};

  const visibility = new Map<HTMLElement, number>();
  let createRenderer: RendererFactory | undefined;
  let loading = false;
  let importFailed = false;
  let ticking = false;
  let nextFrame = -Infinity;
  let storyProgress = 0;
  let lastFrame = 0;
  let scrollPosition = 0;
  let lastScroll = 0;
  let scrollLight = 0;
  let pointerX = 0;
  let pointerY = 0;
  let lightX = 0;
  let lightY = 0;

  const canRender = () => !signal.aborted && !document.hidden && !reducedMotion.matches && !forcedColors.matches;

  const stop = () => {
    if (!ticking) return;
    gsap.ticker.remove(tick);
    ticking = false;
    scrollLight = 0;
    pointerX = pointerY = lightX = lightY = 0;
  };

  function tick(now: number) {
    if (!canRender()) {
      sync();
      return;
    }
    if (now + .001 < nextFrame) return;

    const desktop = finePointer.matches;
    const interval = desktop ? 1 / 30 : 1 / 24;
    nextFrame = Math.max(nextFrame + interval, now + interval * .5);
    const phase = (now % cycleSeconds) / cycleSeconds;
    const blend = 1 - Math.exp(-Math.min(now - lastFrame, .1) * 9);
    lightX += (pointerX - lightX) * blend;
    lightY += (pointerY - lightY) * blend;
    scrollLight += (Math.tanh((scrollPosition - lastScroll) / 36) - scrollLight) * blend;
    lastScroll = scrollPosition;
    lastFrame = now;

    for (const surface of surfaces) {
      const { target, renderer, curve } = surface;
      if (!target || !renderer || !curve) continue;
      if (surface.resized) {
        const { clientWidth: width, clientHeight: height } = target;
        if (!width || !height) continue;
        renderer.resize(target, curve, width, height, desktop, targets.indexOf(target) * .27);
        surface.resized = false;
      }
      renderer.draw(phase, surface.inStory ? storyProgress : -1, lightX, lightY, scrollLight);
      if (!target.hasAttribute('data-glass-live')) target.setAttribute('data-glass-live', '');
    }
  }

  const size = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const surface = surfaces.find((slot) => slot.target === target);
      if (surface) surface.resized = true;
    }
  });

  const unmount = (surface: Surface) => {
    if (!surface.target) return;
    size.unobserve(surface.target);
    surface.target.removeAttribute('data-glass-live');
    surface.target = undefined;
    surface.canvas.remove();
  };

  // Only two accents can render at once, including pairs on the same section.
  const surfaces = Array.from({ length: 2 }, (): Surface => {
    const canvas = document.createElement('canvas');
    const surface: Surface = { canvas, unavailable: false, resized: true };
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      surface.renderer = undefined;
      surface.unavailable = true;
      unmount(surface);
      sync();
    }, { signal });
    canvas.addEventListener('webglcontextrestored', () => {
      surface.unavailable = false;
      sync();
    }, { signal });
    return surface;
  });

  const load = async () => {
    if (loading || importFailed) return;
    loading = true;
    try {
      ({ createSectionGlassRenderer: createRenderer } = await import('./section-glass-renderer'));
    } catch {
      importFailed = true;
    } finally {
      loading = false;
    }
    if (createRenderer) sync();
  };

  function sync() {
    const active = (target: HTMLElement) => surfaces.some((surface) => surface.target === target);
    const visible = canRender() ? [...visibility]
      .filter(([, ratio]) => ratio >= activationRatio)
      .sort(([a, ratioA], [b, ratioB]) => ratioB - ratioA + .12 * (Number(active(b)) - Number(active(a))))
      .slice(0, surfaces.length)
      .map(([target]) => target) : [];

    if (visible.length && !createRenderer) {
      void load();
      return;
    }

    for (const surface of surfaces) {
      if (surface.target && !visible.includes(surface.target)) unmount(surface);
    }

    const pending = visible.filter((target) => !active(target));
    for (const surface of surfaces) {
      const target = pending[0];
      if (!target) break;
      if (surface.target || surface.unavailable) continue;
      surface.renderer ??= createRenderer?.(surface.canvas);
      if (!surface.renderer) {
        surface.unavailable = true;
        continue;
      }
      pending.shift();
      surface.target = target;
      surface.curve = target.dataset.sectionGlass as GlassCurveName;
      surface.inStory = target.closest('[data-story]') !== null;
      surface.resized = true;
      target.append(surface.canvas);
      size.observe(target);
    }

    if (!surfaces.some((surface) => surface.target)) stop();
    else if (!ticking) {
      lastFrame = nextFrame = gsap.ticker.time;
      lastScroll = scrollPosition = window.scrollY;
      ticking = true;
      gsap.ticker.add(tick);
    }
  }

  let observer: IntersectionObserver | undefined;
  let headerOffset = -1;
  const observe = () => {
    const offset = Math.ceil(getHeaderOffset());
    if (headerOffset === offset) return;
    headerOffset = offset;
    observer?.disconnect();
    visibility.clear();
    sync();
    observer = new IntersectionObserver((entries, source) => {
      if (source !== observer) return;
      for (const { target, intersectionRatio } of entries) visibility.set(target as HTMLElement, intersectionRatio);
      sync();
    }, { rootMargin: `-${offset}px 0px 0px`, threshold: [0, activationRatio, .4, .7, 1] });
    for (const target of targets) observer.observe(target);
  };
  observe();

  finePointer.addEventListener('change', () => {
    pointerX = pointerY = 0;
    for (const surface of surfaces) surface.resized = true;
  }, { signal });
  window.addEventListener('pointermove', (event) => {
    if (!ticking || !finePointer.matches || event.pointerType === 'touch') return;
    pointerX = 2 * event.clientX / window.innerWidth - 1;
    pointerY = 2 * event.clientY / window.innerHeight - 1;
  }, { passive: true, signal });
  document.documentElement.addEventListener('pointerleave', () => { pointerX = pointerY = 0; }, { signal });
  window.addEventListener('scroll', () => {
    if (ticking) scrollPosition = window.scrollY;
  }, { passive: true, signal });
  reducedMotion.addEventListener('change', sync, { signal });
  forcedColors.addEventListener('change', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  window.addEventListener('resize', observe, { passive: true, signal });
  signal.addEventListener('abort', () => {
    stop();
    observer?.disconnect();
    size.disconnect();
    for (const surface of surfaces) {
      unmount(surface);
      surface.renderer?.dispose();
    }
  }, { once: true });

  return (progress) => { storyProgress = progress; };
}
