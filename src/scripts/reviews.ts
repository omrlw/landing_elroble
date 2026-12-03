import { reviewPageCount } from '../config/reviews';
import { tabletLayout } from './media';
import { setupTrackGallery } from './track-gallery';

export function setupReviews(gallery: HTMLElement, signal: AbortSignal) {
  setupTrackGallery(gallery, signal, {
    pageCount: (count) => reviewPageCount(count, tabletLayout.matches),
    readingTime: 12000,
  });

  if ('showPopover' in HTMLElement.prototype || typeof HTMLDialogElement === 'undefined') return;
  gallery.addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return;
    const button = target.closest('button[popovertarget]');
    const dialog = button && document.getElementById(button.getAttribute('popovertarget') ?? '');
    if (!(dialog instanceof HTMLDialogElement)) return;
    if (button?.getAttribute('popovertargetaction') === 'hide') dialog.close();
    else if (!dialog.open) dialog.showModal();
  }, { signal });
}
