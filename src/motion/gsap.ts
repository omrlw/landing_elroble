import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);

const styles = getComputedStyle(document.documentElement);

function seconds(token: string) {
  const value = styles.getPropertyValue(`--motion-${token}`).trim();
  return Number.parseFloat(value) / (value.endsWith('ms') ? 1000 : 1);
}

function curve(token: string) {
  const value = styles.getPropertyValue(`--ease-${token}`).trim();
  return CustomEase.create(`roble-${token}`, value.slice('cubic-bezier('.length, -1));
}

export const duration = {
  state: seconds('state'),
  panel: seconds('panel'),
  drawer: seconds('drawer'),
  drawerExit: seconds('drawer-exit'),
  gallery: seconds('gallery'),
  reveal: seconds('reveal'),
  title: seconds('title'),
  beat: seconds('beat'),
  card: seconds('card'),
  photo: seconds('photo'),
  photoManual: seconds('photo-manual'),
  photoAuto: seconds('photo-auto'),
  glass: seconds('glass'),
  scene: seconds('scene'),
  lightSettle: seconds('light-settle'),
};

export const ease = {
  settle: curve('soft'),
  dissolve: curve('in-out'),
  entrance: curve('entrance'),
};

export const titleMask = {
  closed: styles.getPropertyValue('--motion-title-closed').trim(),
  open: styles.getPropertyValue('--motion-title-open').trim(),
};

export { gsap };
