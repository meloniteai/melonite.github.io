import { readFileSync } from 'node:fs';
import { escapeHtml } from '../src/site-layout.ts';
import { figureTitles, figureTable, isFigureId, leaderboardRows, format } from '../src/benchmark-data.ts';
import type { BenchmarkData, FigureId } from '../src/benchmark-data.ts';
import { benchmarkProvider, chartPalette, configurationColor } from '../src/benchmark-theme.ts';

const data: BenchmarkData = JSON.parse(readFileSync(new URL('../public/research/cre-bench/chart-data.json', import.meta.url), 'utf8'));
function renderLeaderboard(): string {
  const configurations = leaderboardRows(data);
  const name = (label: string, family: string) => {
    const provider = benchmarkProvider(family);
    const icon = provider ? `<img class="benchmark-provider-icon" src="../../assets/cre-bench/lab-icons/${provider}.png" width="16" height="16" alt="">` : '';
    return `${icon}<span>${escapeHtml(label)}</span>`;
  };
  return (['score', 'passRate'] as const).map(key => {
    const passing = key === 'passRate';
    const id = passing ? 'pass-rate' : 'baseline';
    const title = passing ? 'Binary pass rate' : 'Mean reward';
    const metric = passing ? 'Pass rate' : 'Mean reward';
    const unit = passing ? '%' : '0–100';
    const value = (c: typeof configurations[number]) => passing ? c.passRate : c.meanReward;
    const ranked = [...configurations].sort((a,b) => value(b)-value(a));
    const best = value(ranked[0]);
    return `<figure class="benchmark-figure benchmark-leaderboard" id="figure-${id}" aria-labelledby="title-${id}" data-leaderboard-reveal>
      <figcaption id="title-${id}"><span>${title} <small>(${unit})</small></span><button disabled data-leaderboard-sort="${key}" data-sort-direction="descending" aria-label="Sort ${metric.toLowerCase()} from lowest to highest">Highest first <span aria-hidden="true">↓</span></button></figcaption>
      <div class="benchmark-leaderboard-scroll" tabindex="0" role="region" aria-label="${title} by model and effort; scroll horizontally on small screens">
        <div class="benchmark-column-chart">
          <div class="benchmark-axis" aria-hidden="true">${[100,75,50,25,0].map(tick=>`<span style="top:${100-tick}%">${tick}${passing?'%':''}</span>`).join('')}</div>
          <ol class="benchmark-columns" style="--model-count:${ranked.length}" role="list" aria-label="${title} by model and effort, highest first">${ranked.map(c=>`<li data-score="${c.meanReward}" data-pass-rate="${c.passRate}" style="--value:${value(c)}"${value(c)===best?' class="benchmark-score-best"':''}><span class="benchmark-model-name">${name(c.label,c.family)}</span><span class="benchmark-meter"><span aria-hidden="true" style="height:${value(c)}%;background:${value(c)===best?chartPalette.navy:passing?chartPalette.teal:configurationColor(c.family)}"></span><span class="benchmark-score-value">${format(value(c))}${passing?'%':''}</span></span></li>`).join('')}</ol>
        </div>
      </div><span class="benchmark-sr-only" data-leaderboard-status aria-live="polite">Sorted by ${metric.toLowerCase()}, descending.</span>
    </figure>`;
  }).join('\n');
}

export function renderBenchmarkFigure(id: string, notes = ''): string {
  if (!isFigureId(id)) throw new Error(`Unknown Blue Cell Bench figure: ${id}`);
  if (id === 'baseline') return renderLeaderboard();
  const { headers, rows } = figureTable(id, data);
  const title = figureTitles[id];
  return `<figure class="benchmark-figure" id="figure-${id}" aria-labelledby="title-${id}">
    <figcaption id="title-${id}">${escapeHtml(title)}</figcaption>
    <div class="benchmark-scroll" tabindex="0" role="region" aria-label="${escapeHtml(title)} chart; scroll horizontally on small screens">
      <div class="benchmark-chart" data-benchmark-chart="${id}" role="img" aria-label="${escapeHtml(title)}. Exact values are in the data table below."><p class="chart-loading">Interactive chart loading. The data table below is available without JavaScript.</p></div>
    </div>
    <details class="benchmark-table"><summary>View data table</summary>
      <div class="benchmark-table-scroll" tabindex="0" role="region" aria-label="${escapeHtml(title)} data"><table><caption>${escapeHtml(title)}</caption><thead><tr>${headers.map(h=>`<th scope="col">${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((v,i)=>i===0?`<th scope="row">${escapeHtml(v)}</th>`:`<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    </details>
    ${notes?`<div class="benchmark-metric-notes">${notes}</div>`:''}
  </figure>\n`;
}

export const dashboardWidgets = [
  { id: 'reward-distributions', title: 'Reward distributions', panels: [{id:'distribution',label:'By model'},{id:'histogram',label:'Overall'}] },
  { id: 'reward-and-passing', title: 'Reward and passing', panels: [{id:'reward-bands',label:'Pass rate by reward'}] },
  { id: 'execution-time', title: 'Execution time', panels: [{id:'duration',label:'Duration'}] },
  { id: 'cost-per-submission', title: 'Cost per submission', panels: [{id:'cost',label:'Cost'}] },
  { id: 'agent-activity', title: 'Agent activity', wide: true, panels: [{id:'tokens',label:'Token use'},{id:'interactions',label:'Steps and tool calls'}] },
] satisfies {id:string;title:string;wide?:boolean;panels:{id:FigureId;label:string}[]}[];

export function renderMetricsDashboard(source: string, renderMarkdown: (source: string)=>string): string {
  const allowed = new Set<string>(dashboardWidgets.flatMap(w=>w.panels.map(p=>p.id)));
  const notes = new Map<string,string>();
  for (const section of source.split(/(?=^## )/m).filter(s=>s.trim())) {
    const body = section.replace(/^## [^\n]+\n/, '');
    const charts = [...body.matchAll(/^```cre-chart\s*\n([a-z-]+)\s*\n```[ \t]*$/gm)];
    if (!charts.length) throw new Error('A dashboard section must contain a Blue Cell Bench chart.');
    charts.forEach((match,i)=>{
      const id = match[1];
      if (!allowed.has(id) || notes.has(id)) throw new Error(`Unknown or duplicate dashboard chart: ${id}`);
      const introduction = i===0 ? body.slice(0,match.index) : '';
      const commentary = body.slice(match.index!+match[0].length,charts[i+1]?.index ?? body.length);
      notes.set(id,renderMarkdown(`${introduction}\n${commentary}`));
    });
  }
  if (notes.size !== allowed.size) throw new Error('The metrics dashboard must include all seven supplementary charts.');
  return `<section class="benchmark-dashboard" aria-label="Supplementary metrics dashboard" data-metrics-dashboard>
    <div class="benchmark-dashboard-grid">${dashboardWidgets.map((widget)=>`<section class="benchmark-widget${'wide' in widget&&widget.wide?' benchmark-widget-wide':''}" aria-labelledby="metric-widget-${widget.id}">
      <header class="benchmark-widget-header"><h3 id="metric-widget-${widget.id}">${widget.title} <a class="section-permalink" href="#metric-widget-${widget.id}" aria-label="Link to ${widget.title}"><span aria-hidden="true">#</span></a></h3><button class="benchmark-expand" data-metric-expand aria-label="Expand ${widget.title}">Expand ↗</button></header>
      ${widget.panels.length>1?`<div class="benchmark-widget-tabs" role="tablist" aria-label="${widget.title} views">${widget.panels.map((panel,j)=>`<button role="tab" id="metric-tab-${panel.id}" aria-controls="metric-panel-${panel.id}" aria-selected="${j===0}" tabindex="${j===0?0:-1}" data-metric-tab="${panel.id}">${panel.label}</button>`).join('')}</div>`:''}
      ${widget.panels.map(panel=>`<div id="metric-panel-${panel.id}" class="benchmark-widget-panel"${widget.panels.length>1?` role="tabpanel" aria-labelledby="metric-tab-${panel.id}"`:''}>${renderBenchmarkFigure(panel.id,notes.get(panel.id))}</div>`).join('')}
    </section>`).join('')}</div>
    <dialog class="benchmark-metric-dialog" data-metric-dialog><div class="benchmark-dialog-bar"><span>Metrics dashboard</span><button data-metric-close aria-label="Close expanded metric">Close ×</button></div><div data-metric-dialog-body></div></dialog>
  </section>`;
}
