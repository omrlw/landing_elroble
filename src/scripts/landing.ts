import { setupMotion } from '../motion';
import { watchGlass } from './glass';
import { setupHeader } from './header';
import { setupHero } from './hero';
import { tabletLayout } from './media';
import { setupPhotoGallery } from './photo-gallery';
import { setupTrackGallery } from './track-gallery';

const lifetime = new AbortController();
const { signal } = lifetime;
const dispose = () => lifetime.abort();
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) dispose();
}, { signal });
if (import.meta.hot) import.meta.hot.dispose(dispose);

for (const gallery of document.querySelectorAll<HTMLElement>('[data-gallery="photos"]')) {
  setupPhotoGallery(gallery, signal);
}

for (const gallery of document.querySelectorAll<HTMLElement>('[data-gallery="track"]')) {
  const reviews = gallery.hasAttribute('data-review-gallery');
  setupTrackGallery(gallery, signal, reviews ? {
    pageCount: () => tabletLayout.matches ? 4 : 3,
    readingTime: 12000,
  } : undefined);

  if (reviews && !('showPopover' in HTMLElement.prototype) && typeof HTMLDialogElement !== 'undefined') {
    gallery.addEventListener('click', ({ target }) => {
      if (!(target instanceof Element)) return;
      const button = target.closest('button[popovertarget]');
      const dialog = button && document.getElementById(button.getAttribute('popovertarget') ?? '');
      if (!(dialog instanceof HTMLDialogElement)) return;
      if (button?.getAttribute('popovertargetaction') === 'hide') dialog.close();
      else dialog.showModal?.();
    }, { signal });
  }
}

setupMotion(signal);
const header = document.querySelector<HTMLElement>('[data-site-header]');
const hero = document.querySelector<HTMLElement>('.opening-hero');
if (header) {
  setupHeader(header, signal);
  if (hero) setupHero(hero, header, signal);
}
watchGlass(signal);
