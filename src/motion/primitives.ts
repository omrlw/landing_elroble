import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { finePointer, phoneLayout } from '../scripts/media';
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SCALE,
  MOTION_STAGGER,
  MOTION_TRIGGER,
  isAboveViewport,
  type MotionProfile,
  type SettlementTracker,
} from './foundations';

export interface RevealLinesOptions {
  tracker?: SettlementTracker;
  /** Skips SplitText DOM wrapping & ResizeObservers (ideal on mobile phones for 60fps touch scroll). */
  simple?: boolean;
  trigger?: Element;
  start?: string;
  scrollTrigger?: boolean;
  duration?: number;
  stagger?: number;
  ease?: string;
  delay?: number;
  yPercent?: number;
  fade?: boolean;
  linesClass?: string;
  aria?: 'auto' | 'hidden' | 'none';
  ignore?: string | Element | Element[];
  onComplete?: () => void;
}

/**
 * Splits a heading into responsive lines with soft clip masks on larger screens,
 * or performs a lightweight single-layer fade-rise when `simple` is enabled on phones.
 * Uses SplitText autoSplit + a completion guard so font settlement or viewport
 * resizes never flash an already-revealed heading back to hidden.
 */
export function revealLines(
  target: HTMLElement | null | undefined,
  options: RevealLinesOptions = {},
): SplitText | undefined {
  if (!target) return;

  const useScrollTrigger = options.scrollTrigger ?? true;
  if (options.tracker?.isSettled(target) || (useScrollTrigger && isAboveViewport(target))) {
    options.tracker?.markSettled(target);
    options.onComplete?.();
    return;
  }

  if (options.simple) {
    gsap.from(target, {
      y: 8,
      opacity: 0,
      duration: options.duration ?? MOTION_DURATION.reveal,
      ease: options.ease ?? MOTION_EASE.editorial,
      delay: options.delay ?? 0,
      clearProps: 'transform,opacity',
      onComplete() {
        options.tracker?.markSettled(target);
        options.onComplete?.();
      },
      ...(useScrollTrigger
        ? {
            scrollTrigger: {
              trigger: options.trigger ?? target,
              start: options.start ?? MOTION_TRIGGER.reveal,
              once: true,
              fastScrollEnd: true,
            },
          }
        : {}),
    });
    return;
  }

  let completed = false;
  const linesClass = options.linesClass ?? 'motion-line';
  const shouldFade = options.fade ?? true;

  return SplitText.create(target, {
    type: 'lines',
    mask: 'lines',
    linesClass,
    aria: options.aria ?? 'auto',
    autoSplit: true,
    ignore: options.ignore,
    onSplit(self) {
      // Hand clipping control back to CSS (.motion-line-mask / .motion-line-hero-mask)
      // so italic descenders and hero leaf accents are never cropped by inline overflow: clip.
      for (const mask of self.masks) {
        if (mask instanceof HTMLElement) mask.style.overflow = '';
      }

      if (completed || !self.lines.length) return;
      if (useScrollTrigger && isAboveViewport(target)) {
        completed = true;
        options.tracker?.markSettled(target);
        options.onComplete?.();
        return;
      }

      const tween = gsap.from(self.lines, {
        yPercent: options.yPercent ?? 68,
        opacity: shouldFade ? 0 : 1,
        duration: options.duration ?? MOTION_DURATION.editorial,
        stagger: options.stagger ?? MOTION_STAGGER.editorial,
        ease: options.ease ?? MOTION_EASE.silk,
        delay: options.delay ?? 0,
        clearProps: 'transform,opacity',
        onComplete() {
          completed = true;
          options.tracker?.markSettled(target);
          options.onComplete?.();
        },
        ...(useScrollTrigger
          ? {
              scrollTrigger: {
                trigger: options.trigger ?? target,
                start: options.start ?? MOTION_TRIGGER.reveal,
                once: true,
                fastScrollEnd: true,
              },
            }
          : {}),
      });

      return tween;
    },
  });
}

export interface RevealGroupOptions {
  tracker?: SettlementTracker;
  trigger?: Element;
  start?: string;
  scrollTrigger?: boolean;
  y?: number;
  x?: number;
  scale?: number;
  duration?: number;
  stagger?: number;
  ease?: string;
  delay?: number;
  clearProps?: string;
}

/**
 * Reveals a cohesive group of elements once and clears inline transform/opacity
 * upon settling so CSS hover, active, and responsive rules retain full ownership.
 */
export function revealGroup(
  targets: ArrayLike<Element | null | undefined> | Element | null | undefined,
  options: RevealGroupOptions = {},
): gsap.core.Tween | undefined {
  const list = targets
    ? 'length' in targets
      ? Array.from(targets)
      : [targets]
    : [];
  const elements = list.filter(
    (el): el is HTMLElement => el instanceof HTMLElement && !options.tracker?.isSettled(el),
  );
  if (!elements.length) return;

  const useScrollTrigger = options.scrollTrigger ?? true;
  const triggerEl = options.trigger ?? elements[0];
  if (useScrollTrigger && isAboveViewport(triggerEl)) {
    options.tracker?.markSettled(...elements);
    return;
  }

  const fromVars: gsap.TweenVars = {
    opacity: 0,
    duration: options.duration ?? MOTION_DURATION.reveal,
    stagger: elements.length > 1 ? (options.stagger ?? MOTION_STAGGER.editorial) : 0,
    ease: options.ease ?? MOTION_EASE.editorial,
    delay: options.delay ?? 0,
    clearProps: options.clearProps ?? 'transform,opacity',
    onComplete() {
      options.tracker?.markSettled(...elements);
    },
  };

  if (options.y !== undefined && options.y !== 0) fromVars.y = options.y;
  if (options.x !== undefined && options.x !== 0) fromVars.x = options.x;
  if (options.scale !== undefined && options.scale !== 1) fromVars.scale = options.scale;

  if (useScrollTrigger) {
    fromVars.scrollTrigger = {
      trigger: triggerEl,
      start: options.start ?? MOTION_TRIGGER.reveal,
      once: true,
      fastScrollEnd: true,
    };
  }

  return gsap.from(elements, fromVars);
}

export interface RevealPhotoOptions {
  tracker?: SettlementTracker;
  trigger?: Element;
  start?: string;
  scrollTrigger?: boolean;
  y?: number;
  fadeFrame?: boolean;
  scaleImg?: boolean;
  photoScale?: number;
  duration?: number;
  ease?: string;
  delay?: number;
  img?: HTMLImageElement | null;
}

/**
 * Editorial photographic reveal: soft frame arrival paired with a subtle desktop
 * lens exhale (`scale -> 1`). Automatically skips inner `img` scaling when
 * `photoScale <= 1` so mobile GPUs avoid mid-scroll texture re-rasterization.
 */
export function revealPhoto(
  frame: HTMLElement | null | undefined,
  options: RevealPhotoOptions = {},
): gsap.core.Timeline | undefined {
  if (!frame) return;

  const useScrollTrigger = options.scrollTrigger ?? true;
  const triggerEl = options.trigger ?? frame;
  if (options.tracker?.isSettled(frame) || (useScrollTrigger && isAboveViewport(triggerEl))) {
    options.tracker?.markSettled(frame);
    return;
  }

  const img = options.img !== undefined ? options.img : frame.querySelector<HTMLImageElement>('img');
  const fadeFrame = options.fadeFrame ?? true;
  const targetScale = options.photoScale ?? MOTION_SCALE.photoReveal;
  const scaleImg = (options.scaleImg ?? true) && targetScale > 1.001;
  const duration = options.duration ?? MOTION_DURATION.photo;
  const ease = options.ease ?? MOTION_EASE.editorial;

  const tl = gsap.timeline({
    delay: options.delay ?? 0,
    onComplete() {
      options.tracker?.markSettled(frame);
    },
    ...(useScrollTrigger
      ? {
          scrollTrigger: {
            trigger: triggerEl,
            start: options.start ?? MOTION_TRIGGER.reveal,
            once: true,
            fastScrollEnd: true,
          },
        }
      : {}),
  });

  if (fadeFrame) {
    tl.from(
      frame,
      {
        opacity: 0,
        y: options.y ?? 14,
        duration: duration * 0.82,
        ease,
        clearProps: 'transform,opacity',
      },
      0,
    );
  }

  if (scaleImg && img) {
    tl.from(
      img,
      {
        scale: targetScale,
        duration: duration * 1.12,
        ease: MOTION_EASE.silk,
        clearProps: 'transform',
      },
      0,
    );
  }

  return tl;
}

export interface BatchRevealOptions {
  tracker?: SettlementTracker;
  start?: string;
  interval?: number;
  batchMax?: number;
  y?: number;
  scale?: number;
  duration?: number;
  stagger?: number;
  ease?: string;
  onBatchEnter?: (batch: HTMLElement[]) => void;
}

/**
 * Row-aware ScrollTrigger.batch choreography for responsive grids.
 * Elements already scrolled past on reload or previously revealed remain visible.
 */
export function batchReveal(
  elements: HTMLElement[],
  options: BatchRevealOptions = {},
): ScrollTrigger[] {
  const pending: HTMLElement[] = [];
  for (const el of elements) {
    if (options.tracker?.isSettled(el) || isAboveViewport(el)) {
      options.tracker?.markSettled(el);
    } else {
      pending.push(el);
    }
  }
  if (!pending.length) return [];

  const y = options.y ?? 14;
  const scale = options.scale ?? 1;
  const duration = options.duration ?? MOTION_DURATION.reveal;
  const stagger = options.stagger ?? MOTION_STAGGER.editorial;
  const ease = options.ease ?? MOTION_EASE.editorial;

  gsap.set(pending, { opacity: 0, y, ...(scale !== 1 ? { scale } : {}) });

  return ScrollTrigger.batch(pending, {
    start: options.start ?? MOTION_TRIGGER.reveal,
    interval: options.interval ?? 0.08,
    batchMax: options.batchMax ?? 4,
    once: true,
    onEnter(batch) {
      const htmlBatch = batch.filter((el): el is HTMLElement => el instanceof HTMLElement);
      gsap.to(htmlBatch, {
        opacity: 1,
        y: 0,
        ...(scale !== 1 ? { scale: 1 } : {}),
        duration,
        stagger,
        ease,
        overwrite: 'auto',
        clearProps: 'transform,opacity',
        onComplete() {
          options.tracker?.markSettled(...htmlBatch);
        },
      });
      options.onBatchEnter?.(htmlBatch);
    },
  });
}

export interface SubtleParallaxOptions {
  trigger: Element;
  start?: string;
  end?: string;
  scrub?: number | boolean;
  from: gsap.TweenVars;
  to: gsap.TweenVars;
}

/**
 * Scrubbed depth parallax for fine-pointer desktop/tablet screens.
 */
export function subtleParallax(
  target: gsap.TweenTarget,
  options: SubtleParallaxOptions,
): gsap.core.Tween {
  return gsap.fromTo(target, options.from, {
    ...options.to,
    ease: 'none',
    scrollTrigger: {
      trigger: options.trigger,
      start: options.start ?? 'top bottom',
      end: options.end ?? 'bottom top',
      scrub: options.scrub ?? 0.55,
      invalidateOnRefresh: true,
    },
  });
}

export type PhotoTransitionMode = 'hero' | 'mosaic' | 'day' | 'default';

export interface CrossfadeHandle {
  cancel(): void;
}

export interface CrossfadeOptions {
  mode: PhotoTransitionMode;
  automatic: boolean;
  onComplete: () => void;
}

/**
 * Interruptible photographic scene crossfade for Hero, Trust, and Day galleries.
 * Uses pure silky opacity on touch/mobile devices to avoid mid-interaction GPU
 * texture reallocations, and gentle lens scale settles on fine-pointer screens.
 */
export function crossfadePhotoScene(
  previous: HTMLElement,
  incoming: HTMLElement,
  { mode, automatic, onComplete }: CrossfadeOptions,
): CrossfadeHandle {
  const duration = automatic ? MOTION_DURATION.photoAuto : MOTION_DURATION.photoManual;
  const allowLensScale = finePointer.matches && !phoneLayout.matches;
  const clearTargets: Array<{ target: gsap.TweenTarget; props: string }> = [];
  const killTargets: Element[] = [previous, incoming];

  const tl = gsap.timeline({
    onComplete() {
      for (const { target, props } of clearTargets) {
        gsap.set(target, { clearProps: props });
      }
      onComplete();
    },
  });

  if (mode === 'hero') {
    const incomingImg = incoming.querySelector<HTMLImageElement>('img');
    const previousImg = previous.querySelector<HTMLImageElement>('img');
    if (incomingImg) killTargets.push(incomingImg);
    if (previousImg) killTargets.push(previousImg);
    gsap.killTweensOf(killTargets);

    clearTargets.push({ target: [incoming, previous], props: 'opacity' });
    tl.fromTo(incoming, { opacity: 0 }, { opacity: 1, duration, ease: MOTION_EASE.flow }, 0);

    if (allowLensScale && incomingImg) {
      clearTargets.push({ target: incomingImg, props: 'transform' });
      tl.fromTo(
        incomingImg,
        { scale: MOTION_SCALE.photoCrossfade },
        { scale: 1, duration: duration * 1.32, ease: MOTION_EASE.silk },
        0,
      );
    }
    if (allowLensScale && previousImg) {
      clearTargets.push({ target: previousImg, props: 'transform' });
      tl.to(previousImg, { scale: 1.012, duration, ease: MOTION_EASE.flow }, 0);
    }
  } else if (mode === 'mosaic') {
    const visibleTiles = [...incoming.querySelectorAll<HTMLElement>('.trust__tile')].filter(
      (tile) => tile.getClientRects().length > 0,
    );
    const tileImgs = allowLensScale
      ? visibleTiles
          .map((tile) => tile.querySelector<HTMLImageElement>('img'))
          .filter((img): img is HTMLImageElement => Boolean(img))
      : [];

    killTargets.push(...visibleTiles, ...tileImgs);
    gsap.killTweensOf(killTargets);

    if (visibleTiles.length) {
      clearTargets.push({ target: visibleTiles, props: 'transform,opacity' });
      tl.fromTo(
        visibleTiles,
        { opacity: 0, ...(allowLensScale ? { y: 7 } : {}) },
        {
          opacity: 1,
          ...(allowLensScale ? { y: 0 } : {}),
          duration: duration * 0.88,
          stagger: visibleTiles.length > 1 ? MOTION_STAGGER.tight : 0,
          ease: MOTION_EASE.editorial,
        },
        0,
      );
      if (tileImgs.length) {
        clearTargets.push({ target: tileImgs, props: 'transform' });
        tl.fromTo(
          tileImgs,
          { scale: 1.03 },
          {
            scale: 1,
            duration: duration * 1.15,
            stagger: MOTION_STAGGER.tight,
            ease: MOTION_EASE.silk,
          },
          0,
        );
      }
    } else {
      clearTargets.push({ target: incoming, props: 'opacity' });
      tl.fromTo(incoming, { opacity: 0 }, { opacity: 1, duration, ease: MOTION_EASE.flow }, 0);
    }
  } else if (mode === 'day') {
    // Day uses `display: contents` on scenes; tiles own independent boxes.
    // Desktop scroll parallax owns `y` on `.day__preview`, so we clear ONLY opacity on tiles.
    const visibleTiles = [...incoming.querySelectorAll<HTMLElement>('[data-gallery-tile]')].filter(
      (tile) => tile.getClientRects().length > 0,
    );
    const tileImgs = allowLensScale
      ? visibleTiles
          .map((tile) => tile.querySelector<HTMLImageElement>('img'))
          .filter((img): img is HTMLImageElement => Boolean(img))
      : [];

    killTargets.push(...visibleTiles, ...tileImgs);
    gsap.killTweensOf(killTargets);

    if (visibleTiles.length) {
      clearTargets.push({ target: visibleTiles, props: 'opacity' });
      if (tileImgs.length) clearTargets.push({ target: tileImgs, props: 'transform' });

      visibleTiles.forEach((tile, idx) => {
        const offset = idx === 0 ? 0 : 0.07;
        const img = allowLensScale ? tile.querySelector<HTMLImageElement>('img') : null;
        tl.fromTo(
          tile,
          { opacity: 0 },
          { opacity: 1, duration: duration * (idx === 0 ? 1 : 0.92), ease: MOTION_EASE.flow },
          offset,
        );
        if (img) {
          tl.fromTo(
            img,
            { scale: idx === 0 ? 1.026 : 1.032 },
            { scale: 1, duration: duration * 1.22, ease: MOTION_EASE.silk },
            offset,
          );
        }
      });
    } else {
      clearTargets.push({ target: incoming, props: 'opacity' });
      tl.fromTo(incoming, { opacity: 0 }, { opacity: 1, duration, ease: MOTION_EASE.flow }, 0);
    }
  } else {
    gsap.killTweensOf(killTargets);
    clearTargets.push({ target: incoming, props: 'opacity' });
    tl.fromTo(incoming, { opacity: 0 }, { opacity: 1, duration, ease: MOTION_EASE.flow }, 0);
  }

  return {
    cancel() {
      tl.kill();
      for (const { target, props } of clearTargets) {
        gsap.set(target, { clearProps: props });
      }
    },
  };
}

/**
 * Animates the architectural light thread glints across AmbientLight SVG arcs
 * strictly on fine-pointer desktop/tablet screens. Disabled on mobile/touch
 * devices to prevent per-frame CPU SVG stroke repaints during swipe scrolling.
 */
export function setupAmbientLights(profile: MotionProfile): void {
  if (profile.lightweight) return;

  const lights = [...document.querySelectorAll<HTMLElement>('[data-ambient-light]')];

  for (const light of lights) {
    // Story scenes manage their own ambient arc choreography inside cinema mode.
    if (light.closest('[data-story]')) continue;
    const host = light.parentElement;
    if (!host) continue;

    const glints = [...light.querySelectorAll<SVGPathElement>('.ambient-light__glint')];
    const area = light.querySelector<HTMLElement>('.ambient-light__area');

    if (glints.length) {
      gsap.fromTo(
        glints,
        { strokeDashoffset: 24 },
        {
          strokeDashoffset: -86,
          ease: 'none',
          scrollTrigger: {
            trigger: host,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        },
      );
    }

    if (area) {
      gsap.fromTo(
        area,
        { '--ambient-drift': '-10px' },
        {
          '--ambient-drift': '10px',
          ease: 'none',
          scrollTrigger: {
            trigger: host,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        },
      );
    }
  }
}

export type PageTone = 'cream' | 'forest-card' | 'forest-full';

export interface ChromaticController {
  /** Called by Story cinema when Chapter 3 (Forest Green table) occupies the stage. */
  setStoryForestActive(active: boolean): void;
  /** Re-evaluates the active chromatic tone deterministically from current scroll. */
  sync(): void;
  dispose(): void;
}

const THEME_COLORS: Record<PageTone, string> = {
  cream: '#f4f1ec',
  'forest-card': '#f4f1ec',
  'forest-full': '#233322',
};

/**
 * Single-owner chromatic continuity coordinator.
 * Guarantees deterministic tone resolution for any scroll direction, velocity,
 * anchor jump, or mid-page reload with zero competing triggers.
 */
export function setupChromaticContinuity(signal: AbortSignal): ChromaticController {
  const root = document.documentElement;
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  interface ToneZone {
    tone: PageTone;
    trigger: ScrollTrigger;
    isStory?: boolean;
  }

  const zones: ToneZone[] = [];
  let storyForestActive = false;
  let currentTone: PageTone | undefined;

  const applyTone = (next: PageTone) => {
    if (currentTone === next) return;
    currentTone = next;
    root.dataset.pageTone = next;
    if (themeMeta) themeMeta.content = THEME_COLORS[next];
  };

  const sync = () => {
    let resolved: PageTone = 'cream';
    for (const zone of zones) {
      if (!zone.trigger.isActive) continue;
      if (zone.isStory) {
        if (storyForestActive) resolved = 'forest-card';
      } else {
        resolved = zone.tone;
      }
    }
    applyTone(resolved);
  };

  const definitions: Array<{ selector: string; tone: PageTone; isStory?: boolean }> = [
    { selector: '#trust-gallery', tone: 'forest-card' },
    { selector: '[data-story]', tone: 'forest-card', isStory: true },
    { selector: '#enfoque', tone: 'forest-card' },
    { selector: '#testimonios', tone: 'forest-full' },
    { selector: '.closing', tone: 'forest-full' },
  ];

  for (const def of definitions) {
    const el = document.querySelector<HTMLElement>(def.selector);
    if (!el) continue;
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 38%',
      end: 'bottom 38%',
      onToggle: sync,
      onRefresh: sync,
    });
    zones.push({ tone: def.tone, trigger, isStory: def.isStory });
  }

  const dispose = () => {
    for (const zone of zones) zone.trigger.kill();
    zones.length = 0;
    delete root.dataset.pageTone;
    if (themeMeta) themeMeta.content = THEME_COLORS.cream;
  };

  signal.addEventListener('abort', dispose, { once: true });
  sync();

  return {
    setStoryForestActive(active: boolean) {
      if (storyForestActive === active) return;
      storyForestActive = active;
      sync();
    },
    sync,
    dispose,
  };
}
