import { duration, ease, gsap } from '../motion/gsap';
import { setupNavGlass } from './nav-glass';
import { desktop, finePointerQuery, reducedMotion } from './media';

export function setupHeader(header: HTMLElement) {
  const menu = header.querySelector<HTMLElement>('#opening-menu');
  const trigger = header.querySelector<HTMLButtonElement>('.site-header__menu');
  const closeButton = header.querySelector<HTMLButtonElement>('[data-nav-close]');
  const menuIcon = trigger?.querySelector('svg');
  const closeIcon = closeButton?.querySelector('svg');
  if (!menu || !trigger || !closeButton || !menuIcon || !closeIcon) return;

  const finePointer = matchMedia(finePointerQuery);
  const events = new AbortController();
  const { signal } = events;
  let restoreFocusOnClose = false;

  const setMenuExpanded = (open: boolean) => trigger.setAttribute('aria-expanded', String(open));

  if ('showPopover' in menu) {
    const drawerContent = menu.querySelectorAll('.site-nav__body, .site-nav__drawer-foot');
    const rows = menu.querySelectorAll('.site-nav__list > li, .site-nav__sublist > li, .site-nav__schedule');
    let drawerMotion: gsap.core.Timeline | undefined;
    let focusFrame = 0;

    const resetDrawerMotion = () => {
      drawerMotion?.kill();
      drawerMotion = undefined;
      gsap.set(menu, { clearProps: 'transform' });
      gsap.set(drawerContent, { clearProps: 'transform,opacity' });
      gsap.set(rows, { clearProps: 'transform,opacity' });
      gsap.set([menuIcon, closeIcon], { clearProps: 'transform,opacity' });
    };

    const syncNavigation = () => {
      if (desktop.matches) {
        if (menu.matches(':popover-open')) {
          restoreFocusOnClose = false;
          menu.hidePopover();
        }
        menu.removeAttribute('popover');
        resetDrawerMotion();
      } else {
        menu.setAttribute('popover', 'auto');
      }
      setMenuExpanded(false);
    };

    const animateDrawer = (opening: boolean) => {
      const interrupted = drawerMotion?.isActive();
      drawerMotion?.kill();

      if (opening) {
        if (!interrupted) {
          gsap.set(menu, { xPercent: 100 });
          gsap.set(drawerContent, { x: 14, opacity: 0.85 });
          gsap.set(rows, { x: 18, opacity: .38 });
          gsap.set(closeIcon, { rotation: -45, scale: 0.65, opacity: 0 });
        }
        drawerMotion = gsap.timeline({ defaults: { ease: ease.entrance } })
          .to(menu, { xPercent: 0, duration: duration.drawer, clearProps: 'transform' }, 0)
          .to(menuIcon, { scale: 0.8, opacity: 0, duration: duration.state }, 0)
          .to(drawerContent, {
            x: 0, opacity: 1, duration: duration.reveal, stagger: 0.055, clearProps: 'transform,opacity',
          }, 0.1)
          .to(rows, { x: 0, opacity: 1, duration: duration.reveal, stagger: .056, clearProps: 'transform,opacity' }, .22)
          .to(closeIcon, {
            rotation: 0, scale: 1, opacity: 1, duration: duration.panel,
            clearProps: 'transform,opacity',
          }, 0.32);
      } else {
        drawerMotion = gsap.timeline({ defaults: { ease: ease.dissolve } })
          .to(menu, { xPercent: 100, duration: duration.drawerExit }, 0)
          .to(drawerContent, { x: 12, opacity: 0.85, duration: duration.panel, stagger: 0.035 }, 0)
          .to(closeIcon, { rotation: 45, scale: 0.7, opacity: 0, duration: duration.state, ease: ease.settle }, 0)
          .to(menuIcon, {
            scale: 1, opacity: 1, duration: duration.state, ease: ease.settle, clearProps: 'transform,opacity',
          }, duration.drawerExit - duration.state);
      }
    };

    menu.addEventListener('beforetoggle', (event) => {
      if (desktop.matches || reducedMotion.matches) return;
      animateDrawer(event.newState === 'open');
    }, { signal });

    menu.addEventListener('toggle', (event) => {
      const open = menu.matches(':popover-open');
      cancelAnimationFrame(focusFrame);
      setMenuExpanded(open);
      if (open) {
        restoreFocusOnClose = true;
        if (event instanceof ToggleEvent && event.newState === 'open') {
          focusFrame = requestAnimationFrame(() => {
            if (menu.matches(':popover-open')) closeButton.focus({ preventScroll: true });
          });
        }
      } else if (restoreFocusOnClose && !desktop.matches) {
        restoreFocusOnClose = false;
        trigger.focus({ preventScroll: true });
      }
    }, { signal });

    menu.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a') && menu.matches(':popover-open')) {
        restoreFocusOnClose = false;
        menu.hidePopover();
      }
    }, { signal });

    desktop.addEventListener('change', syncNavigation, { signal });
    reducedMotion.addEventListener('change', resetDrawerMotion, { signal });
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(focusFrame);
      resetDrawerMotion();
    }, { once: true });
    syncNavigation();
  }

  // Desktop dropdown submenu disclosure & hover intent
  const group = menu.querySelector<HTMLElement>('[data-nav-group]');
  const groupTrigger = group?.querySelector<HTMLButtonElement>('[data-nav-trigger]');
  const groupPanel = group?.querySelector<HTMLElement>('[data-nav-panel]');
  let dismissedWhileHovering = false;
  let openedByHover = false;

  const setSubmenuOpen = (open: boolean, viaHover = false) => {
    if (!group || !groupTrigger) return;
    openedByHover = open && viaHover;
    group.toggleAttribute('data-open', open);
    groupTrigger.setAttribute('aria-expanded', String(open));
  };

  if (group && groupTrigger && groupPanel) {
    groupTrigger.addEventListener('click', () => {
      if (!desktop.matches) return;
      dismissedWhileHovering = false;
      const isOpen = group.hasAttribute('data-open');
      if (isOpen && openedByHover) {
        // Clicking an already hover-opened trigger pins it open instead of closing.
        setSubmenuOpen(true, false);
        return;
      }
      setSubmenuOpen(!isOpen, false);
    }, { signal });

    group.addEventListener('pointerenter', (event) => {
      if (!desktop.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
      if (!dismissedWhileHovering && !group.hasAttribute('data-open')) {
        setSubmenuOpen(true, true);
      }
    }, { signal });

    group.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return;
      dismissedWhileHovering = false;
      if (desktop.matches && !group.contains(document.activeElement)) setSubmenuOpen(false);
    }, { signal });

    group.addEventListener('focusout', (event) => {
      if (!desktop.matches) return;
      const nextFocus = event.relatedTarget;
      if (!(nextFocus instanceof Node) || !group.contains(nextFocus)) {
        setSubmenuOpen(false);
      }
    }, { signal });

    groupPanel.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a')) {
        dismissedWhileHovering = true;
        setSubmenuOpen(false);
      }
    }, { signal });

    document.addEventListener('pointerdown', (event) => {
      if (!desktop.matches || !group.hasAttribute('data-open')) return;
      if (!(event.target instanceof Node) || !group.contains(event.target)) {
        setSubmenuOpen(false);
      }
    }, { signal });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !desktop.matches || !group.hasAttribute('data-open')) return;
      dismissedWhileHovering = true;
      setSubmenuOpen(false);
      groupTrigger.focus({ preventScroll: true });
    }, { signal });

    desktop.addEventListener('change', () => {
      dismissedWhileHovering = false;
      setSubmenuOpen(false);
    }, { signal });
  }

  // Collapse within the first 112px, with a gentle start and finish.
  const setGlassAnchor = setupNavGlass(menu, reducedMotion, signal);
  let expanded = 1;

  const links = Array.from(menu.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')).flatMap((link) => {
    const section = document.getElementById(link.hash.slice(1));
    return section ? [{ link, section }] : [];
  });
  let height = header.getBoundingClientRect().height;
  let frame = 0;
  let current: HTMLAnchorElement | undefined;
  let currentGroup: HTMLElement | undefined;

  const update = () => {
    frame = 0;
    const scrollY = window.scrollY;
    const progress = Math.min(1, Math.max(0, (scrollY - 8) / 104));
    const nextExpanded = reducedMotion.matches
      ? Number(progress < 0.5)
      : 1 - progress * progress * (3 - 2 * progress);
    const boundary = height + 14;
    const visible = links.find(({ section }) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= boundary && rect.bottom > boundary;
    });
    const next = visible?.link ?? (document.documentElement.scrollHeight - scrollY <= window.innerHeight + 3
      ? links.at(-1)?.link
      : undefined);

    if (nextExpanded !== expanded) {
      expanded = nextExpanded;
      header.style.setProperty('--site-header-expanded', String(expanded));
    }
    if (current !== next) {
      current?.removeAttribute('aria-current');
      currentGroup?.removeAttribute('data-current-group');

      next?.setAttribute('aria-current', 'location');
      const nextGroup = next?.closest<HTMLElement>('[data-nav-group]') ?? undefined;
      nextGroup?.setAttribute('data-current-group', '');
      setGlassAnchor(nextGroup ? groupTrigger ?? undefined : next);

      current = next;
      currentGroup = nextGroup;
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const measure = () => {
    height = header.getBoundingClientRect().height;
    schedule();
  };

  const resize = new ResizeObserver(measure);
  resize.observe(header);
  reducedMotion.addEventListener('change', schedule, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  measure();

  return () => {
    events.abort();
    resize.disconnect();
    cancelAnimationFrame(frame);
  };
}
