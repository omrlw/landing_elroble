export const desktop = matchMedia('(min-width: 73rem)');
export const phoneLayoutQuery = '(width < 40rem)';
export const phoneLayout = matchMedia(phoneLayoutQuery);
export const tabletLayout = matchMedia('(40rem <= width < 80rem)');
export const finePointerQuery = '(hover: hover) and (pointer: fine)';
export const finePointer = matchMedia(finePointerQuery);
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const forcedColors = matchMedia('(forced-colors: active)');
