import { setupMotion } from '../motion';
import { setupHeader } from './header';
import { setupHero } from './hero';
import { setupLighting } from './lighting';
import { setupPhotoGallery } from './photo-gallery';
import { setupReviews } from './reviews';
import { setupSectionGlass } from './section-glass';
import { setupTrackGallery } from './track-gallery';

const lifetime = new AbortController();
const { signal } = lifetime;
const dispose = () => lifetime.abort();
window.addEventListener(
  'pagehide',
  (event) => {
    if (!event.persisted) dispose();
  },
  { signal },
);
if (import.meta.hot) import.meta.hot.dispose(dispose);

for (const gallery of document.querySelectorAll<HTMLElement>('[data-gallery="photos"]')) {
  setupPhotoGallery(gallery, signal);
}

for (const gallery of document.querySelectorAll<HTMLElement>('[data-gallery="track"]')) {
  setupTrackGallery(gallery, signal);
}

for (const gallery of document.querySelectorAll<HTMLElement>('[data-review-gallery]')) {
  setupReviews(gallery, signal);
}

const header = document.querySelector<HTMLElement>('[data-site-header]');
const hero = document.querySelector<HTMLElement>('.opening-hero');
if (header) {
  setupHeader(header, signal);
  if (hero) setupHero(hero, header, signal);
}

// Initialize unified motion runtime, Lenis smooth scrolling, and section choreographies
// after interactive gallery states and header/hero measurements are in place.
setupMotion(signal, setupSectionGlass(signal));
setupLighting(signal);
