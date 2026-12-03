import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

// Matches --photo-ratio-portrait and the phone layout in tokens.css.
export const portraitAspect = 9 / 10;
export const portraitMedia = '(width < 40rem)';

const portraitWidths = [360, 640];

export function getPortraitImage(src: ImageMetadata, quality: number, candidates = portraitWidths) {
  const width = Math.min(900, src.width, Math.floor(src.height * portraitAspect));
  return getImage({
    src,
    width,
    height: Math.round(width / portraitAspect),
    widths: [...candidates.filter((candidate) => candidate < width), width],
    fit: 'cover',
    format: 'webp',
    quality,
  });
}
