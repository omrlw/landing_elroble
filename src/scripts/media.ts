export const desktopQuery = '(min-width: 73rem)';
export const wideQuery = '(min-width: 75rem)';
export const tabletQuery = '(min-width: 48rem)';
export const phoneLayoutQuery = '(width < 40rem)';
export const storyDesktopQuery = '(min-width: 62rem) and (min-height: 42rem) and (orientation: landscape)';
export const storyPhoneQuery = `${phoneLayoutQuery} and (min-height: 44rem) and (orientation: portrait)`;
export const finePointerQuery = '(hover: hover) and (pointer: fine)';
export const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
export const allowMotionQuery = '(prefers-reduced-motion: no-preference)';

export const desktop = matchMedia(desktopQuery);
export const phoneLayout = matchMedia(phoneLayoutQuery);
export const tabletLayout = matchMedia('(40rem <= width < 80rem)');
export const finePointer = matchMedia(finePointerQuery);
export const reducedMotion = matchMedia(reducedMotionQuery);
export const forcedColors = matchMedia('(forced-colors: active)');
