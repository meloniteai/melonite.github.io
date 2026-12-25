// The two square illustrations can be replaced independently by article ID.
// GAIA mark from https://gaiare.com/ Organization metadata:
// https://media.base44.com/images/public/69d6f75962def5f2a2ef02ec/ad16971e4_Gaia.jpg
const repeat = (n: number, draw: (i: number) => string) => Array.from({length:n}, (_, i) => draw(i)).join('');

function partnership(logo = '') {
  const orbits = [126, 274].map(x => repeat(32, i =>
    `<ellipse cx="${x}" cy="200" rx="${88 + i * .68}" ry="${104 + i * 1.72}" transform="rotate(${(i-16)*1.5} ${x} 200)" />`)).join('');
  return `<svg viewBox="0 0 400 400" aria-hidden="true">
    <g fill="none" stroke="#739ee0" stroke-width=".55" stroke-opacity=".48">${orbits}</g>
    <text x="104" y="229" text-anchor="middle" font-size="23" fill="#292929" font-weight="600">Melonite</text>
  </svg>
  <img class="resource-mark" src="/assets/twin/twin-medium-black.svg" alt="" />
  <img class="resource-gaia" src="data:image/png;base64,${logo}" alt="" />`;
}

// A small hand-lettered bitmap title, drawn on the same pixel grid as the bevels.
function pixelTitle() {
  const glyphs: Record<string, number[]> = {
    B:[30,17,17,30,17,17,30], L:[16,16,16,16,16,16,31], U:[17,17,17,17,17,17,14],
    E:[31,16,16,30,16,16,31], C:[15,16,16,16,16,16,15], N:[17,25,25,21,19,19,17],
    H:[17,17,17,31,17,17,17],
  };
  return [...'BLUE CELL BENCH'].map((letter,i) => glyphs[letter]?.map((bits,y) =>
    repeat(5, x => bits & (16 >> x) ? `M${i*6+x} ${y}h1v1h-1Z` : '')).join('')).join('');
}

export function workbook() {
  const bevel = (x:number, y:number, w:number, h:number) => `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c6c6c6"/>
    <path d="M${x} ${y+h}v-${h}h${w}" stroke="white" fill="none"/>
    <path d="M${x} ${y+h}h${w}v-${h}" stroke="#222" fill="none"/>
    <path d="M${x+1} ${y+h-1}h${w-2}v-${h-2}" stroke="#777" fill="none"/>`;
  const columns = [24, 127, 178, 196, 248, 300, 348];
  // Synthetic cash flows in thousands. No client data or benchmark results.
  const rows = [
    ['RENT ROLL', 'Units', '', 'Yr 1', 'Yr 2', 'Yr 3'],
    ['Studio', '24', '', '432', '445', '458'],
    ['1 bedroom', '36', '', '756', '779', '802'],
    ['2 bedroom', '18', '', '486', '501', '516'],
    ['Gross rent', '78', '', '1,674', '1,725', '1,776'],
    [],
    ['ASSUMPTIONS'],
    ['Vacancy', '5.0%', '', '(84)', '(86)', '(89)'],
    ['Rent growth', '3.0%'],
    ['Other income', '', '', '26', '27', '28'],
    ['Net revenue', '', '', '1,616', '1,666', '1,715'],
    ['  less expenses', '', '', '(549)', '(566)', '(583)'],
    ['NOI', '', '', '1,067', '1,100', '1,132'],
  ];
  let y = 82;
  const sheetRows = rows.map((values,i) => {
    const top = y;
    const height = i === 5 ? 8 : [0,4,6,10,12].includes(i) ? 20 : 16;
    y += height;
    const total = [4,10,12].includes(i);
    return `${bevel(5,top,19,height)}
      <text x="14" y="${top+height/2+3}" text-anchor="middle" font-size="9">${i+1}</text>
      <path d="M24 ${top}H348" stroke="${total ? '#333' : '#cecece'}"/>
      <g font-weight="${total || i===0 || i===6 ? 'bold' : 'normal'}">
      ${values.map((value,c) => {
        const input = c === 1 && [1,2,3,7,8].includes(i);
        return `${input ? `<rect x="128" y="${top+1}" width="49" height="${height-1}" fill="#2758db"/>` : ''}
          <text x="${c ? columns[c+1]-5 : 29}" y="${top+height/2+4}" text-anchor="${c ? 'end' : 'start'}" fill="${input ? '#fff' : '#141414'}">${value}</text>`;
      }).join('')}</g>`;
  }).join('');
  return `<svg viewBox="0 0 400 400" aria-hidden="true" shape-rendering="crispEdges">
    <rect width="400" height="400" fill="#73afaf"/>
    <g transform="translate(17 32)" font-family="Courier New, monospace" font-size="10.5">
      <rect x="5" y="5" width="366" height="336" fill="#315e61" opacity=".5"/>
      ${bevel(0,0,366,336)}
      <rect x="4" y="4" width="358" height="21" fill="#092080"/>
      <path transform="translate(11 8) scale(2)" d="${pixelTitle()}" fill="white"/>
      ${[308,325,344].map(x=>bevel(x,7,15,14)).join('')}
      <path d="M311 17h8M347 10l8 8m0-8-8 8" stroke="black" stroke-width="2"/>
      <rect x="328" y="10" width="8" height="7" stroke="black" fill="none"/>
      <text x="10" y="39" font-family="Arial, sans-serif" font-size="11" word-spacing="9">File Edit View Insert Format Tools Data</text>
      <rect x="5" y="45" width="53" height="17" fill="white" stroke="#777"/>
      <text x="10" y="57">B8</text><path d="M45 52h8l-4 4Z"/>
      <text x="66" y="57" font-weight="bold" font-style="italic">fx</text>
      <rect x="84" y="45" width="277" height="17" fill="white" stroke="#777"/>
      <text x="90" y="57">5.0%</text>
      <rect x="24" y="82" width="324" height="${y-82}" fill="white"/>
      ${bevel(5,65,19,17)}
      ${repeat(6,i=>`${bevel(columns[i],65,columns[i+1]-columns[i],17)}
        <text x="${(columns[i]+columns[i+1])/2}" y="77" text-anchor="middle">${'ABCDEF'[i]}</text>`)}
      <path d="${columns.map(x=>`M${x} 82V${y}`).join('')}" stroke="#c5c5c5"/>
      ${sheetRows}
      <rect x="127" y="198" width="51" height="16" stroke="black" stroke-width="2" fill="none"/>
      <rect x="176" y="212" width="5" height="5"/>
      <rect x="348" y="65" width="13" height="237" fill="#dedede"/>
      ${bevel(348,65,13,14)}${bevel(348,82,13,53)}${bevel(348,288,13,14)}
      <path d="M350 75h9l-4-6ZM350 292h9l-4 6Z"/>
      <path d="M5 302H361" stroke="#777"/>
      <path d="M20 303h85l-7 15H27Z" fill="white" stroke="#555"/>
      <text x="35" y="314" font-weight="bold">Pro forma</text><text x="116" y="314">Debt</text>
      <rect x="170" y="303" width="178" height="14" fill="#e2e2e2"/>
      ${bevel(170,303,14,14)}${bevel(185,303,68,14)}${bevel(334,303,14,14)}
      <path d="M179 306v8l-6-4ZM338 306v8l6-4Z"/>
      <path d="M5 320H361" stroke="#888"/>
      <text x="9" y="331" font-size="10">Ready</text>
    </g>
  </svg>`;
}

export const resourceArt: Record<string, (logo?: string) => string> = {
  'blue-cell-bench': workbook,
  'gaia-re-partner': partnership,
};
