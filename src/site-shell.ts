import './typography.ts';

function bindHeader() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;
  const nav = header.querySelector<HTMLElement>('.site-nav')!;
  const button = nav.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const contact = nav.querySelector<HTMLAnchorElement>('.partner-link')!;
  const heroCopy = document.querySelector('.landing-hero .introduction')?.parentElement;
  const panel = nav.querySelector<HTMLElement>('#mobile-menu')!;
  const phone = matchMedia('(max-width: 735px), (pointer: coarse) and (max-width: 960px) and (max-height: 480px)');
  for (const link of nav.querySelectorAll(':scope > a:not(.partner-link)')) panel.append(link.cloneNode(true));
  const toggle = (open: boolean) => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };
  const reset = () => {
    toggle(false);
    button.hidden = !phone.matches;
    if (heroCopy) {
      if (phone.matches) heroCopy.append(contact);
      else nav.insertBefore(contact, button);
    }
  };
  reset();
  phone.addEventListener('change', reset);
  window.addEventListener('pageshow', reset);
  button.addEventListener('click', event => {
    toggle(panel.hidden);
    if (!panel.hidden && event.detail === 0) panel.querySelector('a')?.focus({ preventScroll: true });
  });
  nav.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (event.target !== button && !panel.contains(event.target as Node)) return;
    event.preventDefault();
    toggle(true);
    const links = [...panel.querySelectorAll('a')];
    const index = links.indexOf(event.target as HTMLAnchorElement);
    const next = event.key === 'ArrowDown' ? index + 1 : (index <= 0 ? links.length : index) - 1;
    links[next % links.length].focus({ preventScroll: true });
  });
  nav.addEventListener('click', event => {
    if ((event.target as Element).closest('a')) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      toggle(false);
      button.focus({ preventScroll: true });
    }
  });
  const dismiss = (event: Event) => {
    if (!panel.hidden && !nav.contains(event.target as Node)) toggle(false);
  };
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  // Keep the header's space in normal flow and skip hidden controls when tabbing.
  const syncVisibility = () => {
    const away = window.scrollY > 0;
    if (away === header.inert) return;
    if (away) toggle(false);
    header.inert = away;
  };
  window.addEventListener('scroll', syncVisibility, { passive: true });
  window.addEventListener('pageshow', syncVisibility);
  syncVisibility();
}

// The landing page creates its header during module evaluation.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindHeader, { once: true });
else queueMicrotask(bindHeader);
