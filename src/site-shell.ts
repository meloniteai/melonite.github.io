import './typography.ts';

function bindHeader() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;
  const logo = header.querySelector<HTMLElement>('.site-logo')!;
  const nav = header.querySelector<HTMLElement>('.site-nav')!;
  const button = nav.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const panel = nav.querySelector<HTMLElement>('#mobile-menu')!;
  const phone = matchMedia('(max-width: 735px), (pointer: coarse) and (max-width: 960px) and (max-height: 480px)');
  for (const link of nav.querySelectorAll(':scope > a')) panel.append(link.cloneNode(true));
  const toggle = (open: boolean) => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };
  const reset = () => {
    toggle(false);
    button.hidden = !phone.matches;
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const style = header.style;

  // Measure only on resize or font changes. The sticky box stays in flow
  // at its original size while the glass and its contents move inside it.
  const measure = () => {
    const width = header.clientWidth;
    const mark = logo.getBoundingClientRect();
    const menu = nav.getBoundingClientRect();
    const available = document.documentElement.clientWidth - mark.width - menu.width;
    const gap = Math.min(width < 540 ? 16 : 24, Math.max(8, available - 32));
    const inset = (width - mark.width - menu.width - gap) / 2;
    const padding = Math.min(18, Math.max(8, (available - gap) / 2 - 4));
    style.setProperty('--mark-x', inset + 'px');
    style.setProperty('--menu-x', -inset + 'px');
    style.setProperty('--compact-inset', (inset - padding) + 'px');
    document.documentElement.style.setProperty('--header-height', header.clientHeight + 'px');
  };
  const smooth = (t: number) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
  };
  let docked = false;
  let previous = -1;
  let frame = 0;
  const render = () => {
    frame = 0;
    const y = window.scrollY;
    const nextDocked = y >= 12 || (docked && y > 0);
    if (nextDocked !== docked) {
      docked = nextDocked;
      header.classList.toggle('is-docked', docked);
    }
    // The phone header floats at its original width, including the wordmark.
    header.classList.toggle('is-compact', docked && !phone.matches);
    // Sample the latest position once per frame, with no catch-up animation.
    const progress = phone.matches ? 0
      : reduced.matches ? Number(docked) : Math.min(1, Math.max(0, (y - 12) / 156));
    if (progress === previous) return;
    previous = progress;
    // Finish hiding the wordmark before a fast scroll brings the links across it.
    header.classList.toggle('is-contracting', progress > .4);
    style.setProperty('--contract', String(smooth(progress)));
  };
  const update = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };
  const size = new ResizeObserver(measure);
  for (const part of [header, logo, nav]) size.observe(part);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('pageshow', update);
  reduced.addEventListener('change', update);
  phone.addEventListener('change', update);
  measure();
  render();
}

// The landing page creates its header during module evaluation.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindHeader, { once: true });
else queueMicrotask(bindHeader);
