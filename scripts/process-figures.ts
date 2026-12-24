import { escapeHtml } from '../src/site-layout.ts';

const label = (x: number, y: number, text: string, align = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${align}" fill="#171717" stroke="none" font-size="18" font-weight="400">${escapeHtml(text)}</text>`;
const series = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('');

// Continuous washes across the whole plate, independent of sample values.
function wash(id: string, axis: string, colors: string[]) {
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${axis}>
    ${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}
  </linearGradient></defs>`;
}

// Repeat the same punched-paper motif in the scattered and indexed material.
function taskArchive() {
  return wash('archive-ink', 'x1="20" x2="374" y1="0" y2="0"',
    ['#62bcb9', '#74b2df', '#5592e1', '#70babb', '#5688c2']) + series(3, row => {
    const y = 56 + row * 74;
    const fragments = series(9, col => series(5, r => {
      const index = (col * 11 + r * 7 + row * 9) % 17;
      if (index > col + 4) return '';
      return `<rect x="${20+col*10}" y="${r*10-23}" width="7" height="7" opacity="${.2 + index*.055}"/>`;
    }));
    const tracks = series(5, i => {
      const dy = (i-2)*10;
      return `<path class="matrix-trace" pathLength="1" d="M108 ${dy} C138 ${dy} 138 ${dy*.4} 168 ${dy*.4}" />`;
    });
    const records = series(3, col => {
      const x = 168 + col*72;
      const holes = series(6, c => series(4, r => {
        const value = (r*5 + c*3 + row*4 + col*7 + r*c) % 11;
        return `<rect x="${x+8+c*8}" y="${r*8-15}" width="6" height="6" opacity="${value < 5 ? .1 : value*.087}"/>`;
      }));
      return `<path data-tint d="M${x} -27h52l10 10v44h-62Z" stroke="#94b8eb" stroke-opacity=".7"/>
        <g class="task-record" style="--start:${35+col*2+row}%" stroke="none" fill="url(#archive-ink)">
          ${holes}<path d="M${x+8} -21h14v2h-14Z" opacity=".65"/>
        </g>`;
    });
    return `<g transform="translate(0 ${y})" style="--start:${28+row*2}%">
      <g stroke="none" fill="url(#archive-ink)">${fragments}</g>
      <g stroke="#659adb" stroke-width=".8" stroke-opacity=".56">${tracks}</g>
      ${records}
    </g>`;
  });
}

// Parallel paths converge at a common register and return along the outer arc.
function feedbackLoop() {
  // Each stroke samples the original ink plus one feathered spot.
  // The paint tile spans the full loop, including its negative y range.
  const count = 15;
  const paints = series(count, i => `
    <radialGradient id="glint-${i}" href="#loop-light" gradientUnits="userSpaceOnUse" r="55" cx="-100" cy="-100"/>
    <pattern id="route-${i}" patternUnits="userSpaceOnUse" viewBox="0 -32 400 200" x="0" y="-32" width="400" height="200">
      <rect y="-32" width="400" height="200" fill="url(#loop-ink)"/>
      <rect y="-32" width="400" height="200" fill="url(#glint-${i})"/>
    </pattern>`);
  const routes = series(count, i => {
    const offset = (i-7)*3.6;
    const y = 124 + offset;
    const radius = 62 + offset;
    return `<path class="matrix-trace" pathLength="1" style="--start:${29+i*.68}%;--glint:url(#route-${i})"
      d="M107 ${y} C150 ${y} 159 ${124-offset*.3} 200 ${124-offset*.3}
         S252 ${y} 293 ${y} a${radius} ${radius} 0 0 0 0 ${-2*radius}
         H107 a${radius} ${radius} 0 0 0 0 ${2*radius}Z"
      stroke="url(#loop-ink)" stroke-width=".9" stroke-opacity=".56"/>`;
  });
  const registers = series(3, index => {
    const x = 86 + index*93;
    return `<g style="--start:${31+index*3}%">
      <path data-tint d="M${x} 92h42v64h-42Z" stroke="#99bdec" stroke-opacity=".6"/>
      <g class="matrix-nodes" fill="#538cdf" stroke="none">
        ${series(4, c => series(7, r => `<rect x="${x+6+c*8}" y="${97+r*8}" width="6" height="6" opacity="${.08+((c*5+r*3+index*r)%8)*.1}"/>`))}
      </g>
    </g>`;
  });
  return `${wash('loop-ink', 'x1="54" y1="123" x2="324" y2="0"',
    ['#619be0', '#599cd6', '#51b7b5', '#6dbcc2', '#638ed0'])}
    <defs>
      <radialGradient id="loop-light">
        <stop stop-color="#dbfffa"/>
        <stop offset=".4" stop-color="#affbf0" stop-opacity=".72"/>
        <stop offset=".75" stop-color="#89ece6" stop-opacity=".16"/>
        <stop offset="1" stop-color="#89ece6" stop-opacity="0"/>
      </radialGradient>
      ${paints}
    </defs>
    <g transform="translate(0 65)">
    ${routes}
    <g stroke="none" fill="url(#loop-ink)" opacity=".75" class="matrix-nodes" style="--start:36%">
      ${series(9, i => `<circle cx="${120+i*20}" cy="${0+((i*5)%13-6)*3.6}" r="2.6"/>`)}
    </g>
    ${registers}
  </g>`;
}

// Abstract layout only. The repeating tiles have no data scale or axes.
function evaluationField() {
  const grid = Array.from({length: 17}, (_, i) =>
    `M${24+22*i} 20v220` + (i <= 10 ? `M24 ${20+22*i}h352` : '')).join('');
  const tiles = Array.from({length: 16}, (_, col) => {
    // Pick one visible tile per column, with neighboring flips far apart.
    const turnRow = [4, 9, 1, 6, 0, 5, 7, 1, 3, 8, 0, 5, 2, 9, 4, 6][col];
    const cells = Array.from({length: 10}, (_, row) => {
      const shade = [0, .12, .28, .48, .68, .38, .16, 0][(col + row * 3 + Math.floor(col/4)) % 8];
      if (!shade) return '';
      // Broad overlapping washes vary the pigment without moving any tile.
      const washAt = (x: number, y: number, w: number, h: number) =>
        Math.exp(-(((col - x) / w) ** 2 + ((row - y) / h) ** 2));
      const density = .72 + .69 * washAt(2, 2.7, 3.1, 2.2)
        + .84 * washAt(10.7, 6.4, 3.7, 2.5) + .45 * washAt(13, .3, 2.5, 2)
        - .28 * washAt(6, 1, 3, 3);
      const opacity = Math.min(.91, shade * density).toFixed(3);
      const bounds = `x="${25+col*22}" y="${21+row*22}" width="20" height="20"`;
      const tile = `<rect ${bounds} opacity="${opacity}"/>`;
      if (row !== turnRow) return tile;
      const delay = (col * 7 % 16) * .7 + (col % 3) * .09;
      return `<g class="turn-tile" style="--delay:${delay.toFixed(2)}s">${tile}</g>
        <svg ${bounds} overflow="hidden" style="--delay:${delay.toFixed(2)}s">
          <rect y="-10" width="20" height="40" class="tile-sheen" fill="url(#tile-gloss)" opacity="0"/>
        </svg>`;
    }).join('');
    return `<g class="matrix-column" style="--start:${30+col*.75}%">${cells}</g>`;
  }).join('');
  const routes = [
    [[35,97],[101,97],[145,53],[211,53],[277,119],[365,119]],
    [[35,185],[79,185],[145,119],[189,119],[255,185],[321,185],[365,141]],
    [[101,229],[145,185],[189,185],[233,141],[299,141],[343,97],[343,31]],
  ].map((points,i) => `<g style="--start:${34+i*3}%">
    <polyline class="matrix-trace" points="${points.join(' ')}" pathLength="1" stroke="#5285c6" stroke-width="1.1" stroke-opacity=".62"/>
    <g class="matrix-nodes" fill="#548ad0">${points.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="1.95"/>`).join('')}</g>
  </g>`).join('');
  return `${wash('matrix-ink', 'x1="64" y1="36" x2="332" y2="218"',
    ['#578ecb', '#6cbebc', '#91bbec', '#508acb', '#56b6b3'])}
    <defs><linearGradient id="tile-gloss" gradientUnits="userSpaceOnUse" x1="7" y1="7" x2="13" y2="13">
      <stop stop-color="#efffff" stop-opacity="0"/>
      <stop offset=".32" stop-color="#f6ffff" stop-opacity=".35"/>
      <stop offset=".5" stop-color="#fff"/>
      <stop offset=".68" stop-color="#f6ffff" stop-opacity=".35"/>
      <stop offset="1" stop-color="#efffff" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${grid}" stroke="#b4cce8" stroke-width=".65"/>
    <g fill="url(#matrix-ink)" stroke="none">${tiles}</g>
    <g stroke="none">${routes}</g>`;
}

const callout = (depth: number, line: string, text: string) =>
  `<g data-callout="${depth}"><path pathLength="1" d="${line}"/>${text}</g>`;

const plates = {
  files: {
    description: 'Three layers of deal evidence, analysis and judgment overlap.',
    art: `<path d="M207 82V177" stroke-dasharray="2 4"/>
      ${[83,130,177].map((y,i) => `<path data-depth="${2-i}" d="M36 ${y+15}l192-76 126 46-192 76Z" stroke="#4377b8" stroke-opacity=".68" stroke-linecap="round" stroke-dasharray=".35 3.1"/>`).join('')}
      ${callout(2,'M90 84H34V51',label(12,43,'Judgment','start'))}
      ${callout(1,'M285 121h74v-8',label(387,105,'Analysis','end'))}
      ${callout(0,'M256 181h98v26',label(388,224,'Deal files','end'))}`,
  },
  comparisons: {
    description: 'Abstract task matrix with connected paths representing shared evaluation criteria.',
    art: evaluationField(),
  },
  tasks: {
    description: 'Fragments of workflow evidence are organized into a library of structured training tasks.',
    art: taskArchive(),
  },
  curve: {
    description: 'Schematic learning curve showing how held-out performance may rise during training. No measured results are shown.',
    art: `<g class="curve-axes" stroke="#537fc6" stroke-opacity=".62" stroke-width=".8">
        <path pathLength="1" d="M38 218H376"/>
        <path pathLength="1" d="M38 218V27"/>
      </g>
      <path class="ink-curve" pathLength="1" d="M38 198C102 113 119 138 175 98S257 65 363 50" stroke="#537fc6" stroke-width="1.25" stroke-opacity=".62"/>`,
  },
  tools: {
    description: 'Signals pass through successive workflow stages and loop back as feedback for refinement.',
    art: feedbackLoop(),
  },
};

export function processFigure(key: keyof typeof plates): string {
  const { art, description } = plates[key];
  const layers = key === 'files' ? [0, 1, 2] : key === 'comparisons' ? [] : [null];
  return `<div class="process-figure" data-plate="${key}" role="img" aria-label="${escapeHtml(description)}">
    ${layers.map(depth => `<canvas${depth === null ? '' : ` data-depth="${depth}"`} width="800" height="520" aria-hidden="true"></canvas>`).join('')}
    <svg viewBox="0 0 400 260" aria-hidden="true" fill="none" stroke="#222" stroke-width="1" stroke-linejoin="round">
      ${art}
    </svg>
  </div>`;
}
