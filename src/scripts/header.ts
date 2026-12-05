import { desktop, finePointer, forcedColors, reducedMotion } from './media';

export function setupHeader(header: HTMLElement, signal: AbortSignal) {
  const menu = header.querySelector<HTMLElement>('#opening-menu');
  const trigger = header.querySelector<HTMLButtonElement>('.site-header__menu');
  if (!menu || !trigger) return;

  const supportsPopover = 'showPopover' in menu;
  const alignMenu = () => {
    const inset = document.documentElement.clientWidth - trigger.getBoundingClientRect().right;
    menu.style.setProperty('--nav-trigger-inset', `${inset}px`);
  };
  const alignOpenMenu = () => {
    if (supportsPopover && !desktop.matches && menu.matches(':popover-open')) alignMenu();
  };

  if (supportsPopover) {
    const menuLinks = menu.querySelectorAll<HTMLAnchorElement>('a:not([tabindex])');
    const needsExitFallback = !CSS.supports('overlay: auto');

    const syncNavigation = () => {
      if (desktop.matches) {
        if (menu.matches(':popover-open')) menu.hidePopover();
        menu.removeAttribute('popover');
      } else {
        menu.setAttribute('popover', 'auto');
      }

      // WebKit can skip implicit link tab stops in the popover.
      for (const link of menuLinks) {
        if (desktop.matches) link.removeAttribute('tabindex');
        else link.tabIndex = 0;
      }

      const open = !desktop.matches && menu.matches(':popover-open');
      if (needsExitFallback) menu.inert = !desktop.matches && !open;
      trigger.setAttribute('aria-expanded', String(open));
    };

    menu.addEventListener('beforetoggle', (event) => {
      const open = event.newState === 'open';
      if (open) {
        if (needsExitFallback) menu.inert = false;
        alignMenu();
      }
      trigger.setAttribute('aria-expanded', String(open));
    }, { signal });

    if (needsExitFallback) {
      menu.addEventListener('toggle', () => {
        menu.inert = !desktop.matches && !menu.matches(':popover-open');
      }, { signal });
    }

    menu.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a') && menu.matches(':popover-open')) {
        // Let the browser follow the link and move focus before closing the popover.
        requestAnimationFrame(() => {
          if (!signal.aborted && menu.matches(':popover-open')) menu.hidePopover();
        });
      }
    }, { signal });

    desktop.addEventListener('change', syncNavigation, { signal });
    window.addEventListener('resize', alignOpenMenu, { passive: true, signal });
    signal.addEventListener('abort', () => {
      for (const link of menuLinks) link.removeAttribute('tabindex');
      if (needsExitFallback) menu.inert = false;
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
  let expanded = 1;

  const links = Array.from(menu.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')).flatMap((link) => {
    const section = document.getElementById(link.hash.slice(1));
    return section ? [{ link, section, top: 0, bottom: 0 }] : [];
  });
  let height = header.getBoundingClientRect().height;
  let lastScroll = 0;
  let frame = 0;
  let current: HTMLAnchorElement | undefined;
  let currentGroup: HTMLElement | undefined;
  const indicator = menu.querySelector<HTMLElement>('[data-nav-indicator]');
  const rail = indicator?.parentElement;
  let indicatorAnimation: Animation | undefined;
  let indicatorLeft = 0;
  let indicatorWidth = 0;

  const moveIndicator = (animate = false) => {
    if (!rail || !indicator) return;
    const target = currentGroup ? groupTrigger : current;
    if (!desktop.matches || forcedColors.matches || !target) {
      indicatorAnimation?.cancel();
      indicator.hidden = true;
      return;
    }

    const targetBox = target.getBoundingClientRect();
    const railLeft = rail.getBoundingClientRect().left;
    const left = targetBox.left - railLeft;
    const width = targetBox.width;
    if (!width) return;
    const moved = left !== indicatorLeft || width !== indicatorWidth;
    if (!indicator.hidden && !moved) {
      if (reducedMotion.matches) indicatorAnimation?.cancel();
      return;
    }
    const start = animate && !indicator.hidden && !reducedMotion.matches
      ? indicator.getBoundingClientRect()
      : undefined;
    indicatorAnimation?.cancel();
    indicatorLeft = left;
    indicatorWidth = width;
    indicator.style.insetInlineStart = `${left}px`;
    indicator.style.width = `${width}px`;
    indicator.hidden = false;
    if (start) {
      indicatorAnimation = indicator.animate([
        { transform: `translateX(${start.left - targetBox.left}px) scaleX(${start.width / width})` },
        { transform: 'none' },
      ], { duration: 360, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
  };

  const update = () => {
    frame = 0;
    const scrollY = window.scrollY;
    const progress = Math.min(1, Math.max(0, (scrollY - 8) / 104));
    const nextExpanded = reducedMotion.matches
      ? Number(progress < 0.5)
      : 1 - progress * progress * (3 - 2 * progress);
    const boundary = scrollY + height + 14;
    const visible = links.find(({ top, bottom }) => top <= boundary && bottom > boundary);
    const next = visible?.link ?? (lastScroll - scrollY <= 3 ? links.at(-1)?.link : undefined);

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

      current = next;
      currentGroup = nextGroup;
      moveIndicator(true);
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const measure = () => {
    const position = window.scrollY;
    lastScroll = document.documentElement.scrollHeight - window.innerHeight;
    for (const item of links) {
      const { top, bottom } = item.section.getBoundingClientRect();
      item.top = position + top;
      item.bottom = position + bottom;
    }
    schedule();
  };

  const resize = new ResizeObserver(measure);
  // The header's compensating margin keeps section positions stable as it contracts.
  const headerResize = new ResizeObserver(([entry]) => {
    height = entry.borderBoxSize?.[0]?.blockSize ?? header.getBoundingClientRect().height;
    alignOpenMenu();
    schedule();
  });
  headerResize.observe(header, { box: 'border-box' });
  for (const { section } of links) resize.observe(section);
  const railResize = new ResizeObserver(() => moveIndicator());
  if (rail) railResize.observe(rail);
  // These containers also account for the content between navigation anchors.
  for (const section of document.querySelectorAll('#contenido, #comunidad')) resize.observe(section);
  window.addEventListener('resize', measure, { passive: true, signal });
  reducedMotion.addEventListener('change', schedule, { signal });
  for (const mode of [desktop, reducedMotion, forcedColors]) {
    mode.addEventListener('change', () => moveIndicator(), { signal });
  }
  window.addEventListener('scroll', schedule, { passive: true, signal });
  measure();

  signal.addEventListener('abort', () => {
    headerResize.disconnect();
    resize.disconnect();
    railResize.disconnect();
    indicatorAnimation?.cancel();
    if (indicator) indicator.hidden = true;
    cancelAnimationFrame(frame);
  }, { once: true });
}
