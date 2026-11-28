export function createPagination(rail: HTMLElement | null, signal: AbortSignal) {
  if (!rail) return;
  const markers = rail.querySelectorAll<HTMLElement>('[data-gallery-dot]');
  if (!markers.length) return;

  const indicator = document.createElement('span');
  indicator.className = 'gallery-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  rail.append(indicator);
  rail.setAttribute('data-pagination-ready', '');

  let active = 0;
  const place = () => {
    const marker = markers[active];
    const width = marker?.offsetWidth;
    if (!width) {
      indicator.hidden = true;
      return;
    }
    rail.style.setProperty('--dot-position', `${marker.offsetLeft + width / 2}px`);
    indicator.hidden = false;
  };
  indicator.hidden = true;
  const resize = new ResizeObserver(place);
  resize.observe(rail);
  signal.addEventListener('abort', () => {
    resize.disconnect();
    markers[active]?.removeAttribute('data-dot-active');
    indicator.remove();
    rail.removeAttribute('data-pagination-ready');
    rail.style.removeProperty('--dot-position');
  }, { once: true });

  return {
    select(index: number) {
      if (active !== index) markers[active]?.removeAttribute('data-dot-active');
      active = index;
      markers[active]?.setAttribute('data-dot-active', '');
      place();
    },
  };
}
