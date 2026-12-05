import gsap from 'gsap';
import { reducedMotion } from '../scripts/media';
import { MOTION_MEDIA, createMotionProfile, type MotionProfile } from './foundations';
import { setupChromaticContinuity } from './primitives';
import { createMotionRuntime } from './runtime';
import { setupApproachMotion } from './sections/approach';
import { setupCommunityMotion } from './sections/community';
import { setupDayMotion } from './sections/day';
import { setupFaqMotion } from './sections/faq';
import { setupHeroMotion } from './sections/hero';
import { setupProgramMotion } from './sections/program';
import { setupStoryMotion } from './sections/story';
import { setupTestimonialsMotion } from './sections/testimonials';
import { setupTourMotion } from './sections/tour';
import { setupTrustMotion } from './sections/trust';

const sectionMotion = [
  ['#trust-gallery', setupTrustMotion],
  ['#centro-de-dia', setupDayMotion],
  ['#enfoque', setupApproachMotion],
  ['#programa', setupProgramMotion],
  ['#recorrido', setupTourMotion],
  ['#testimonios', setupTestimonialsMotion],
  ['#preguntas', setupFaqMotion],
  ['.closing', setupCommunityMotion],
] as const;

/** Initializes shared motion and mounts section entrances as they approach the viewport. */
export function setupMotion(signal: AbortSignal, setStoryGlassProgress: (progress: number) => void): void {
  if (signal.aborted) return;

  const runtime = createMotionRuntime(signal);
  const chromatic = setupChromaticContinuity(signal);

  // Story manages its own responsive cinema vs flow matchMedia so its sticky stage
  // geometry is established before downstream sections calculate ScrollTrigger offsets.
  const disposeStory = setupStoryMotion(runtime, chromatic, setStoryGlassProgress);

  const mm = gsap.matchMedia();

  mm.add(
    {
      allowMotion: MOTION_MEDIA.allowMotion,
      phone: MOTION_MEDIA.phone,
      tablet: MOTION_MEDIA.tablet,
      desktop: MOTION_MEDIA.desktop,
      wide: MOTION_MEDIA.wide,
      finePointer: MOTION_MEDIA.finePointer,
    },
    (context) => {
      if (!context.conditions?.allowMotion) {
        chromatic.sync();
        return;
      }

      const profile = createMotionProfile(context.conditions, runtime);
      setupHeroMotion(profile);
      runtime.scheduleRefresh();

      const pending = new Map<Element, (profile: MotionProfile) => void>();
      // Keep asynchronously created tweens in the current media context for reversion.
      const mount = context.add('setupSection', (setup: (profile: MotionProfile) => void) => setup(profile));
      const observer = new IntersectionObserver((entries) => {
        let mounted = false;
        for (const { target, isIntersecting } of entries) {
          const setup = pending.get(target);
          if (!isIntersecting || !setup) continue;
          observer.unobserve(target);
          pending.delete(target);
          mount(setup);
          mounted = true;
        }
        // Phone entrances keep their layout boxes. Refreshing here can interrupt a native anchor scroll.
        if (mounted && !profile.compact) runtime.scheduleRefresh();
      }, { rootMargin: '360px 0px' });

      for (const [selector, setup] of sectionMotion) {
        const section = document.querySelector(selector);
        if (!section) continue;
        pending.set(section, setup);
        observer.observe(section);
      }

      return () => {
        observer.disconnect();
        pending.clear();
      };
    },
  );

  // Single authoritative listener keeping downstream ScrollTriggers aligned when native FAQ
  // <details> items expand or collapse (waits for the 320ms CSS disclosure transition when animated).
  const faqDetails = [...document.querySelectorAll<HTMLDetailsElement>('#preguntas details')];
  for (const details of faqDetails) {
    details.addEventListener(
      'toggle',
      () => runtime.scheduleRefresh(reducedMotion.matches ? 40 : 360),
      { signal },
    );
  }

  signal.addEventListener(
    'abort',
    () => {
      mm.revert();
      disposeStory();
      chromatic.dispose();
      runtime.dispose();
    },
    { once: true },
  );
}
