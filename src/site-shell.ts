import './typography.ts';

function bindHeader() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;
  const logo = header.querySelector<HTMLElement>('.site-logo')!;
  const nav = header.querySelector<HTMLElement>('.site-nav')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const style = header.style;

  // Measure only on resize or font changes. The sticky box stays in flow
  // at its original size while the glass and its contents move inside it.
  const measure = () => {
    const width = header.clientWidth;
    const mark = logo.getBoundingClientRect();
    const menu = nav.getBoundingClientRect();
    const stacked = getComputedStyle(header).flexDirection === 'column';
    const available = document.documentElement.clientWidth - mark.width - menu.width;
    const gap = Math.min(stacked ? 16 : 24, Math.max(8, available - 32));
    const inset = (width - mark.width - menu.width - gap) / 2;
    const padding = Math.min(18, Math.max(8, (available - gap) / 2 - 4));
    const lift = stacked ? header.clientHeight - (mark.height + menu.height) / 2 : 0;
    style.setProperty('--mark-offset', stacked ? 'calc(50% - ' + mark.width / 2 + 'px)' : '0px');
    style.setProperty('--mark-x', (stacked ? -(menu.width + gap) / 2 : inset) + 'px');
    style.setProperty('--menu-x', (stacked ? (mark.width + gap) / 2 : -inset) + 'px');
    style.setProperty('--menu-lift', lift + 'px');
    style.setProperty('--trim', (stacked ? header.clientHeight - mark.height : 0) + 'px');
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
    // Sample the latest position once per frame, with no catch-up animation.
    const progress = reduced.matches ? Number(docked) : Math.min(1, Math.max(0, (y - 12) / 156));
    if (progress === previous) return;
    previous = progress;
    // Finish hiding the wordmark before a fast scroll brings the links across it.
    header.classList.toggle('is-contracting', progress > .4);
    style.setProperty('--contract', String(smooth(progress)));
    // Keep links inside the curved ends as the stacked mobile menu rises.
    style.setProperty('--slide', String(smooth(progress / .7)));
    style.setProperty('--shift', String(smooth((progress - .38) / .5)));
    style.setProperty('--rise', String(smooth((progress - .53) / .47)));
  };
  const update = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };
  const size = new ResizeObserver(measure);
  for (const part of [header, logo, nav]) size.observe(part);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('pageshow', update);
  reduced.addEventListener('change', update);
  measure();
  render();
}

// The landing page creates its header during module evaluation.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindHeader, { once: true });
else queueMicrotask(bindHeader);
