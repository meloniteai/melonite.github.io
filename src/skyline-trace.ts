// Roofline sketch in the same poster coordinates as the facade anchors.
// The final ascent follows the west side of the landmark's setbacks.
const roofs = [
  [-1350, 1290], [-1220, 1250], [-1175, 1259], [-1018, 1205],
  [-963, 1194], [-927, 1101], [-826, 1048], [-701, 1103],
  [-655, 1096], [-612, 1014], [-534, 984], [-451, 1010],
  [-402, 1068], [-302, 1053], [-236, 1063], [-209, 961],
  [-52, 871], [0, 884], [28, 740], [138, 674], [201, 631],
  [286, 653], [298, 519], [305, 479], [342, 327], [372, 257],
  [387, 179], [425, 132], [435, 83], [482, 25],
];

export function createRoofTrace(container: HTMLElement, motion: boolean, onReveal: (animation: Animation) => void) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
  svg.innerHTML = `<defs><linearGradient id="roof-fade" x1="0" y1="1" x2="1" y2="0">
    <stop stop-color="var(--trendline-teal, #397d7c)" stop-opacity="0"/>
    <stop offset=".09" stop-color="var(--trendline-teal, #397d7c)" stop-opacity=".5"/>
    <stop offset=".58" stop-color="#217775" stop-opacity=".76"/>
    <stop offset=".63" stop-color="#176968" stop-opacity=".81"/>
    <stop offset=".68" stop-color="#b6fff3" stop-opacity=".9"/>
    <stop offset=".77" stop-color="#affff0" stop-opacity=".9"/>
    <stop offset=".86" stop-color="#eefffc" stop-opacity="1"/>
    <stop offset=".94" stop-color="#f5fffd" stop-opacity=".9"/>
    <stop offset="1" stop-color="#f5fffd" stop-opacity="0"/>
  </linearGradient></defs>
  <path fill="none" stroke="url(#roof-fade)" stroke-width="1" stroke-linejoin="round"
        pathLength="1" stroke-dasharray="1 1"/> `;
  const path = svg.querySelector('path')!;
  container.append(svg);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    draw();
  });
  function draw() {
    observer.disconnect();
    path.getAnimations().forEach(animation => animation.cancel());
    if (motion && !reduced.matches) {
      const reveal = path.animate([{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }],
        { duration: 2550, easing: 'cubic-bezier(.32,.08,.27,1)' });
      onReveal(reveal);
    }
    path.style.strokeDashoffset = '0';
  }
  function finish() {
    if (reduced.matches) draw();
  }
  container.addEventListener('skyline-return', draw);
  if (motion && !reduced.matches) {
    path.style.strokeDashoffset = '1';
    observer.observe(container);
  }
  reduced.addEventListener('change', finish);

  return {
    resize(left: number, scale: number, verticalScale: number, copyRight: number, copyBottom: number) {
      // The printed walls fade out just beneath the copy. Follow that
      // visible edge where a wrapped subtitle leaves less room for the line.
      const points = roofs.filter(([x]) => x > left).map(([x, y]) => {
        const px = (x - left) * scale;
        const py = y * scale * verticalScale;
        const clearance = copyBottom + 3 + (y - 980) * .025;
        return [px, copyRight && px < copyRight + 20 ? Math.max(py, clearance) : py];
      });
      // On the tightest layout, climb in the margin between the subtitle
      // and the first visible wall rather than cutting through its lettering.
      for (const point of points) {
        if (point[0] > copyRight && point[0] < copyRight + 20 && point[1] >= copyBottom) {
          point[0] = copyRight + 6;
        }
      }
      // Start at the visible edge when the mobile camera crops the low-rises.
      if (left > roofs[0][0]) points.unshift([0, 980 * scale * verticalScale]);
      // Round the last line of text before climbing on compact desktops.
      const turn = points.findIndex(([x, y]) => x > copyRight + 20 && y < copyBottom);
      if (copyRight && turn > 0 && points[turn - 1][0] < copyRight + 6) {
        points.splice(turn, 0, [copyRight + 7, copyBottom + 4], [copyRight + 13, points[turn][1] + 6]);
      }
      let d = 'M' + points[0];
      for (let i = 1; i < points.length - 1; i++) {
        const [x, y] = points[i];
        const toward = ([a, b]: number[]) => [x + .16 * (a - x), y + .16 * (b - y)];
        d += ' L' + toward(points[i - 1]) + ' Q' + points[i] + ' ' + toward(points[i + 1]);
      }
      path.setAttribute('d', d + ' L' + points[points.length - 1]);
      // Leave a soft opening under long lines of copy at narrow breakpoints.
      svg.style.maskImage = copyRight ?
        `linear-gradient(to right, transparent ${copyRight}px, black ${copyRight + 8}px),
         linear-gradient(to bottom, transparent ${copyBottom - 5}px, black ${copyBottom + 2}px)` : 'none';
    },
    dispose() {
      observer.disconnect();
      container.removeEventListener('skyline-return', draw);
      reduced.removeEventListener('change', finish);
      svg.remove();
    },
  };
}
