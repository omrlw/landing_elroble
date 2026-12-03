export const desktop = matchMedia('(min-width: 73rem)');
const phoneLayoutQuery = '(width < 40rem)';
export const phoneLayout = matchMedia(phoneLayoutQuery);
export const storyDesktopQuery = '(min-width: 62rem) and (min-height: 42rem) and (orientation: landscape)';
export const storyPhoneQuery = `${phoneLayoutQuery} and (min-height: 44rem) and (orientation: portrait)`;
export const tabletLayout = matchMedia('(40rem <= width < 80rem)');
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
