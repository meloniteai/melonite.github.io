export function mountBenchmarkUI(): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const leaderboards = [...document.querySelectorAll<HTMLElement>('[data-leaderboard-reveal]')];
  leaderboards.forEach(figure => figure.querySelector<HTMLButtonElement>('[data-leaderboard-sort]')!.disabled = false);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set<Animation>();
  let revealObserver: IntersectionObserver | undefined;
  const finishReveals = () => {
    revealObserver?.disconnect();
    leaderboards.forEach(figure => {
      figure.dataset.leaderboardReveal = 'complete';
    });
    animations.forEach(animation => animation.cancel());
    animations.clear();
  };
  // HTML starts fully visible. Only enhance when the reveal APIs are available.
  if (!motion.matches && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
    revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const figure = entry.target as HTMLElement;
        revealObserver!.unobserve(figure);
        if (figure.dataset.leaderboardReveal === 'complete') continue;
        figure.dataset.leaderboardReveal = 'complete';
        figure.querySelectorAll<HTMLElement>('.benchmark-meter > [aria-hidden]').forEach((mark,index) => {
          const animation = mark.animate([{transform:'scaleY(0)'},{transform:'scaleY(1)'}], {
            duration: 900, delay: index * 30, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards',
          });
          animations.add(animation);
          animation.onfinish = () => { animations.delete(animation); animation.cancel(); };
        });
      }
    }, {threshold: 0.12});
    leaderboards.forEach(figure => {
      if (figure.dataset.leaderboardReveal === 'complete') return;
      figure.dataset.leaderboardReveal = 'pending';
      revealObserver!.observe(figure);
    });
  }
  motion.addEventListener('change', event => { if (event.matches) finishReveals(); }, {signal});
  window.addEventListener('beforeprint', finishReveals, {signal});
  const dashboard = document.querySelector<HTMLElement>('[data-metrics-dashboard]');
  const dialog = dashboard?.querySelector<HTMLDialogElement>('[data-metric-dialog]');
  let expanded: { figure: HTMLElement; placeholder: Comment; opener: HTMLButtonElement } | undefined;

  function selectTab(tab: HTMLButtonElement) {
    const widget = tab.closest<HTMLElement>('.benchmark-widget')!;
    widget.querySelectorAll<HTMLButtonElement>('[data-metric-tab]').forEach(button=>{
      const selected = button === tab;
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex = selected ? 0 : -1;
      document.getElementById(button.getAttribute('aria-controls')!)!.hidden = !selected;
    });
  }

  dashboard?.querySelectorAll<HTMLButtonElement>('[data-metric-tab][aria-selected="true"]').forEach(selectTab);
  if (dashboard) dashboard.dataset.dashboardEnhanced = 'true';

  document.addEventListener('click',event=>{
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.dataset.leaderboardSort) {
      const figure = button.closest<HTMLElement>('.benchmark-leaderboard')!;
      const list = figure.querySelector<HTMLOListElement>('.benchmark-columns')!;
      const ascending = button.dataset.sortDirection === 'descending';
      const key = button.dataset.leaderboardSort;
      const rows = [...list.children] as HTMLElement[];
      rows.sort((a,b)=>(ascending?1:-1)*(Number(a.dataset[key])-Number(b.dataset[key])));
      list.append(...rows);
      const metric = key==='score'?'mean reward':'pass rate';
      button.dataset.sortDirection = ascending?'ascending':'descending';
      button.innerHTML = `${ascending?'Lowest':'Highest'} first <span aria-hidden="true">${ascending?'↑':'↓'}</span>`;
      button.setAttribute('aria-label', `Sort ${metric} from ${ascending?'highest to lowest':'lowest to highest'}`);
      list.setAttribute('aria-label', `${metric} by model and effort, ${ascending?'lowest':'highest'} first`);
      figure.querySelector('[data-leaderboard-status]')!.textContent = `Sorted by ${metric}, ${ascending?'ascending':'descending'}.`;
    } else if (button.dataset.metricTab) selectTab(button);
    else if (button.hasAttribute('data-metric-expand') && dialog) {
      const figure = button.closest('.benchmark-widget')!.querySelector<HTMLElement>('.benchmark-widget-panel:not([hidden]) .benchmark-figure')!;
      const placeholder = document.createComment('Expanded metric');
      figure.before(placeholder);
      expanded = {figure,placeholder,opener:button};
      dialog.querySelector('[data-metric-dialog-body]')!.append(figure);
      dialog.setAttribute('aria-labelledby',figure.getAttribute('aria-labelledby')!);
      dialog.showModal();
    } else if (button.hasAttribute('data-metric-close')) dialog?.close();
  }, {signal});

  dashboard?.addEventListener('keydown',event=>{
    const tab = (event.target as Element).closest<HTMLButtonElement>('[data-metric-tab]');
    if (!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...tab.closest('[role="tablist"]')!.querySelectorAll<HTMLButtonElement>('[data-metric-tab]')];
    const index = event.key==='Home'?0:event.key==='End'?tabs.length-1:(tabs.indexOf(tab)+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    selectTab(tabs[index]);
    tabs[index].focus();
  }, {signal});

  function restoreMetric() {
    if (!expanded) return;
    const {figure,placeholder,opener} = expanded;
    placeholder.replaceWith(figure);
    expanded = undefined;
    opener.focus({preventScroll:true});
  }
  dialog?.addEventListener('close',restoreMetric,{signal});
  return ()=>{
    dialog?.close();
    restoreMetric();
    finishReveals();
    controller.abort();
    dashboard?.removeAttribute('data-dashboard-enhanced');
    dashboard?.querySelectorAll<HTMLElement>('.benchmark-widget-panel').forEach(panel=>{panel.hidden=false;});
  };
}
