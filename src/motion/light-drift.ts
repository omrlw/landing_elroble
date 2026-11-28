import { duration } from './gsap';

const radiansPerSecond = 0.6;
const scrollLimit = 0.18;

export function createLightDrift() {
  let remaining = 0;
  let phase = 0;
  let scrollPhase = 0;

  return {
    get active() { return remaining > 0; },
    get phase() { return phase; },
    get scrollPhase() { return scrollPhase; },
    wake(scrollDelta = 0) {
      remaining = duration.lightSettle;
      scrollPhase = Math.max(-scrollLimit, Math.min(scrollLimit, scrollPhase + scrollDelta * 0.0014));
    },
    advance(step: number) {
      remaining = Math.max(0, remaining - step);
      phase += radiansPerSecond * step * (remaining / duration.lightSettle);
      scrollPhase = remaining ? scrollPhase * Math.exp(-4 * step) : 0;
    },
  };
}
