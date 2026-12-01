import { setupNavGlass } from './nav-glass';
import { desktop, finePointer, reducedMotion } from './media';

export function setupHeader(header: HTMLElement, signal: AbortSignal) {
  const menu = header.querySelector<HTMLElement>('#opening-menu');
  const trigger = header.querySelector<HTMLButtonElement>('.site-header__menu');
  const closeButton = header.querySelector<HTMLButtonElement>('[data-nav-close]');
  if (!menu || !trigger || !closeButton) return;

  let restoreFocusOnClose = false;
  const setMenuExpanded = (open: boolean) => trigger.setAttribute('aria-expanded', String(open));

  if ('showPopover' in menu) {
    const syncNavigation = () => {
      if (desktop.matches) {
        if (menu.matches(':popover-open')) {
          restoreFocusOnClose = false;
          menu.hidePopover();
        }
        menu.removeAttribute('popover');
      } else {
        menu.setAttribute('popover', 'auto');
      }
      setMenuExpanded(false);
    };

    menu.addEventListener('toggle', () => {
      const open = menu.matches(':popover-open');
      setMenuExpanded(open);
      if (open) {
        restoreFocusOnClose = true;
        closeButton.focus({ preventScroll: true });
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
    return section ? [{ link, section, top: 0, bottom: 0 }] : [];
  });
  let height = header.getBoundingClientRect().height;
  let lastScroll = 0;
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
      setGlassAnchor(nextGroup ? groupTrigger ?? undefined : next);

      current = next;
      currentGroup = nextGroup;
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
    schedule();
  });
  headerResize.observe(header, { box: 'border-box' });
  for (const { section } of links) resize.observe(section);
  // These containers also account for the content between navigation anchors.
  for (const section of document.querySelectorAll('#contenido, #comunidad')) resize.observe(section);
  window.addEventListener('resize', measure, { passive: true, signal });
  reducedMotion.addEventListener('change', schedule, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  measure();

  signal.addEventListener('abort', () => {
    headerResize.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
  }, { once: true });
}
