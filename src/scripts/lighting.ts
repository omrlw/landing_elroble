import { forcedColors, reducedMotion } from './media';

export function setupLighting(signal: AbortSignal) {
  const canvas = document.querySelector<HTMLCanvasElement>('.opening-hero__light');
  const hero = canvas?.closest<HTMLElement>('.opening-hero');
  if (!canvas || !hero || signal.aborted) return;

  const enabled = () => !reducedMotion.matches && !forcedColors.matches && !document.hidden;
  let heroVisible = false;
  let requested = false;
  const loadHero = async () => {
    if (requested || !heroVisible || !enabled()) return;
    requested = true;
    try {
      const image = hero.querySelector<HTMLImageElement>('.hero-media__scene img');
      await image?.decode().catch(() => {});
      if (signal.aborted) return;
      if (!heroVisible || !enabled()) {
        requested = false;
        return;
      }
      const { setupHeroLight } = await import('./hero-light');
      if (!signal.aborted) setupHeroLight(hero, canvas, signal);
    } catch {
      canvas.parentElement?.setAttribute('data-light-fallback', '');
    } finally {
      if (requested) visibility.disconnect();
    }
  };
  const visibility = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    void loadHero();
  });
  visibility.observe(canvas);

  const sync = () => { void loadHero(); };
  reducedMotion.addEventListener('change', sync, { signal });
  forcedColors.addEventListener('change', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  signal.addEventListener('abort', () => visibility.disconnect(), { once: true });
}
