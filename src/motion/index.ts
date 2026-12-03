import gsap from 'gsap';
import { reducedMotion } from '../scripts/media';
import { MOTION_MEDIA, createMotionProfile } from './foundations';
import { setupAmbientLights, setupChromaticContinuity } from './primitives';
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

/**
 * Bootstraps the complete El Roble motion system in strict top-to-bottom DOM order:
 * 1. Unified Motion Runtime (GSAP + ScrollTrigger + SplitText + single Lenis on gsap.ticker)
 * 2. Single-owner Chromatic Continuity controller
 * 3. Section choreographies scoped to gsap.matchMedia (responsive + prefers-reduced-motion)
 * 4. Architectural AmbientLight scroll threads
 */
export function setupMotion(signal: AbortSignal): void {
  if (signal.aborted) return;

  const runtime = createMotionRuntime(signal);
  const chromatic = setupChromaticContinuity(signal);

  // Story manages its own responsive cinema vs flow matchMedia so its sticky stage
  // geometry is established before downstream sections calculate ScrollTrigger offsets.
  const disposeStory = setupStoryMotion(runtime, chromatic);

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
    ({ conditions }) => {
      if (!conditions?.allowMotion) {
        chromatic.sync();
        return;
      }

      const profile = createMotionProfile(conditions, runtime);

      // Register section choreographies strictly top-to-bottom along the page.
      setupHeroMotion(profile);
      setupTrustMotion(profile);
      // (Story occupies DOM slot 3 and is already mounted above.)
      setupDayMotion(profile);
      setupApproachMotion(profile);
      setupProgramMotion(profile);
      setupTourMotion(profile);
      setupTestimonialsMotion(profile);
      setupFaqMotion(profile);
      setupCommunityMotion(profile);
      setupAmbientLights(profile);

      runtime.scheduleRefresh();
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
