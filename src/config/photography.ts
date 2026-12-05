import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

// Matches --photo-ratio-portrait and the phone layout in tokens.css.
export const portraitAspect = 9 / 10;
export const portraitMedia = '(width < 40rem)';

export const focalPointPositions = {
  auto: undefined,
  center: '50% 50%',
  top: '50% 18%',
  bottom: '50% 82%',
  left: '20% 50%',
  right: '80% 50%',
  'top-left': '20% 20%',
  'top-right': '80% 20%',
  'bottom-left': '20% 80%',
  'bottom-right': '80% 80%',
} as const;

export type FocalPoint = keyof typeof focalPointPositions;

export function photoStyle(focalPoint?: FocalPoint, fallbackPosition?: string): string | undefined {
  const position =
    (focalPoint && focalPoint !== 'auto' ? focalPointPositions[focalPoint] : undefined) ??
    fallbackPosition;
  return position ? `object-position: ${position}` : undefined;
}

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
