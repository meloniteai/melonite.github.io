// The canvas is a fixed, high-resolution print surface. Accumulate density
// before mapping it to ink so overlapping clouds keep their fine grain.
type Plate = 'files' | 'comparisons' | 'tasks' | 'curve' | 'tools';


export function drawField(canvas: HTMLCanvasElement, plate: Plate) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const depth = Number(canvas.dataset.depth ?? 0);
  let seed = 3731 + 101 * depth;
  function random() {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  // A light printed tint confined to the exact diagram geometry.
  if (plate !== 'files' && plate !== 'curve') {
    ctx.scale(width / 400, height / 260);
    for (const path of canvas.parentElement!.querySelectorAll<SVGPathElement>('[data-tint]')) {
      // Map the local card coordinates into the canvas's SVG viewBox.
      const group = path.closest('g[transform]') as SVGGElement | null;
      const offset = group?.transform.baseVal.getItem(0).matrix;
      const shape = new Path2D(path.getAttribute('d')!);
      ctx.save();
      ctx.translate(offset?.e ?? 0, offset?.f ?? 0);
      ctx.clip(shape);
      ctx.translate(-(offset?.e ?? 0), -(offset?.f ?? 0));
      const tint = ctx.createLinearGradient(0, 0, 0, 240);
      tint.addColorStop(0, '#bed6ff');
      tint.addColorStop(1, '#eff6ff');
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 400, 260);
      ctx.fillStyle = 'rgba(78,131,216,.4)';
      for (let i = 0; i < 22000; i++) ctx.fillRect(random() * 400, random() * 260, .7, .7);
      ctx.restore();
    }
    return;
  }

  const field = new Float32Array(width * height);
  const normal = () => (random() + random() + random() + random() - 2) * 1.73;
  function stipple(x: number, y: number, strength = 1) {
    const col = Math.round(x * width / 400);
    const row = Math.round(y * height / 260);
    if (col < 2 || row < 2 || col >= width - 2 || row >= height - 2) return;
    const offset = row * width + col;
    const fade = Math.min(1, x / 28, (400 - x) / 28, y / 30, (260 - y) / 30);
    const ink = strength * fade * (.25 + random());
    field[offset] += ink;
    field[offset + 1] += ink * .44;
    field[offset - 1] += ink * .44;
    field[offset + width] += ink * .44;
    field[offset - width] += ink * .44;
  }
  // Small overlapping wisps within a broader envelope.
  function cloud(x: number, y: number, w: number, h: number, count: number, slope = 0) {
    for (let i = 0; i < count; i++) {
      const dx = normal() * w;
      const dy = normal() * h;
      for (let j = 0; j < 32; j++) {
        const u = dx + normal() * w * .28;
        stipple(x + u, y + dy + normal() * h * .3 + slope * u);
      }
    }
  }
  if (plate === 'curve') {
    // Sample the actual SVG stroke. The decorative grain carries no values.
    const line = canvas.parentElement!.querySelector<SVGPathElement>('.ink-curve')!;
    const length = line.getTotalLength();
    for (let i = 0; i <= 360; i++) {
      const t = i / 360;
      const { x, y } = line.getPointAtLength(t * length);
      const spread = 14 + 7 * Math.sin(12 * t) ** 2 + 6 * Math.sin(21 * t);
      for (let j = 0; j < 340; j++) {
        const px = x + normal() * 10;
        const py = y + normal() * spread + spread * .38;
        if (px > 39 && py < 217) {
          stipple(px, py, .28 * Math.min(1, (px - 39) / 16, (217 - py) / 18));
        }
      }
    }
  } else {
    // Print each plane once. Its outline and pigment share the same timeline.
    const cy = 177 - depth * 47;
    for (let i = 0; i < 58000; i++) {
      const u = random() * 2 - 1, v = random() * 2 - 1;
      const x = 195 + 96 * u + 63 * v;
      const y = cy - 38 * u + 23 * v + 5 * Math.sin(5 * u + depth) * Math.cos(3 * v);
      const fuzz = random() ** 3 * 13;
      stipple(x + normal() * fuzz, y + normal() * (fuzz + 1), .48);
    }
    cloud(163 + depth * 31, cy, 47, 10, 580, -.34);
  }
  const image = ctx.createImageData(width, height);
  const pixels = image.data;
  for (let i = 0; i < field.length; i++) {
    const ink = 1 - Math.exp(-field[i] * .65);
    pixels[i * 4] = 139 - ink * 50;
    pixels[i * 4 + 1] = 192 - ink * 52;
    pixels[i * 4 + 2] = 255 - ink * 32;
    if (plate === 'files') {
      // Tint the existing print, retaining each point's density and alpha.
      const t = Math.min(1, Math.max(0, ((i % width) / width - .12) * 1.3));
      pixels[i * 4] = 182 - 105 * t - ink * 24;
      pixels[i * 4 + 1] = 221 - 81 * t - ink * 22;
      pixels[i * 4 + 2] = 255 - 20 * t - ink * 8;
    }
    // Modulate pigment only. Each plane shares one wash in page space.
    const x = (i % width) / width;
    const y = Math.floor(i / width) / height;
    const position = plate === 'files' ? x * .76 + y * .24 : x - .24 * y;
    const teal = .86 * Math.exp(-(((position - .33) / .16) ** 2));
    const deepBlue = .92 * Math.exp(-(((position - (plate === 'files' ? .68 : .76)) / .13) ** 2));
    const blue = 1 - teal - deepBlue;
    pixels[i * 4] = blue * pixels[i * 4] + teal * 73 + deepBlue * 73;
    pixels[i * 4 + 1] = blue * pixels[i * 4 + 1] + teal * 183 + deepBlue * 128;
    pixels[i * 4 + 2] = blue * pixels[i * 4 + 2] + teal * 181 + deepBlue * 198;
    pixels[i * 4 + 3] = 255 * ink;
  }
  ctx.putImageData(image, 0, 0);
}

const figures = [...document.querySelectorAll<HTMLElement>('.process-figure')];
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const visible = new Set<HTMLElement>();
function selectActive() {
  const distance = (el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    return Math.abs(box.top + box.height / 2 - innerHeight / 2);
  };
  const active = motion.matches && !document.hidden
    ? [...visible].sort((a, b) => distance(a) - distance(b))[0] : null;
  updateGrain(active);
  updateGlints(active);
  figures.forEach(el => el.classList.toggle('is-active', el === active));
}

const desktop = matchMedia('(min-width: 850px) and (min-height: 620px)');
// Move the light source along the actual stroke, including the curved
// return. A radius smaller than the loop height isolates each pass.
const routes = Array.from(document.querySelectorAll<SVGPathElement>('[data-plate="tools"] .matrix-trace'), (path, i) => ({
  path,
  light: document.getElementById(`glint-${i}`)!,
  length: path.getTotalLength(),
  period: 5600 + (i * 2 % 5) * 740,
  phase: i * .381966,
}));
let glintFrame = 0;
let lastGlint = 0;
function illuminate(now: number) {
  glintFrame = requestAnimationFrame(illuminate);
  if (now - lastGlint < 1000 / 30) return;
  lastGlint = now;
  for (const { path, light, length, period, phase } of routes) {
    const point = path.getPointAtLength(length * ((now / period + phase) % 1));
    light.setAttribute('cx', String(point.x));
    light.setAttribute('cy', String(point.y));
  }
}
function updateGlints(active: HTMLElement | undefined | null) {
  if (active?.dataset.plate === 'tools') {
    if (!glintFrame) glintFrame = requestAnimationFrame(illuminate);
  } else if (glintFrame) {
    cancelAnimationFrame(glintFrame);
    glintFrame = 0;
  }
}

// Warp the cached print in narrow vertical strips. The central mass moves
// most, leaving the edges, labels and scroll-driven transforms in place.
const prints = new Map<HTMLCanvasElement, HTMLCanvasElement>();
let frame = 0;
let lastPaint = 0;
function ripple(now: number) {
  frame = requestAnimationFrame(ripple);
  if (now - lastPaint < 1000 / 30) return;
  lastPaint = now;
  for (const [plane, print] of prints) {
    const ctx = plane.getContext('2d')!;
    const depth = Number(plane.dataset.depth);
    const phase = now * .00135 + depth * 2.1;
    const center = (177 - depth * 47) * 2;
    ctx.clearRect(0, 0, plane.width, plane.height);
    for (let x = 0; x < plane.width; x += 4) {
      const u = (x - 390) / 340;
      const envelope = Math.max(0, 1 - u * u);
      const shift = envelope * (19 * Math.sin(phase + 4 * u) + 8 * Math.sin(phase * 1.4 - 7 * u));
      const stretch = .12 * envelope * Math.cos(phase - 5 * u);
      ctx.drawImage(print, x, 0, 4, print.height, x, shift - center * stretch, 4, print.height * (1 + stretch));
    }
  }
}
function updateGrain(active: HTMLElement | undefined | null) {
  const running = desktop.matches && window.scrollY > 1 && active?.dataset.plate === 'files';
  if (!running && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const [plane, print] of prints) {
      const ctx = plane.getContext('2d')!;
      ctx.clearRect(0, 0, plane.width, plane.height);
      ctx.drawImage(print, 0, 0);
    }
  } else if (running && !frame) {
    for (const plane of active.querySelectorAll('canvas')) {
      if (prints.has(plane)) continue;
      const print = plane.cloneNode(false) as HTMLCanvasElement;
      print.getContext('2d')!.drawImage(plane, 0, 0);
      prints.set(plane, print);
    }
    frame = requestAnimationFrame(ripple);
  }
}
desktop.addEventListener('change', selectActive);

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const el = entry.target as HTMLElement;
    if (entry.isIntersecting) visible.add(el);
    else visible.delete(el);
  }
  selectActive();
}, { threshold: [0, .25, .5, .75, 1] });

for (const figure of figures) {
  for (const canvas of figure.querySelectorAll('canvas')) {
    drawField(canvas, figure.dataset.plate as Plate);
  }
  observer.observe(figure);
}
motion.addEventListener('change', selectActive);
document.addEventListener('visibilitychange', selectActive);

// Both plates can be fully visible during a handoff, with no intersection
// threshold crossed. Keep the small animated details on the nearer plate.
let pending = false;
let atTop = window.scrollY <= 1;
window.addEventListener('scroll', () => {
  const wasAtTop = atTop;
  atTop = window.scrollY <= 1;
  if (pending || !motion.matches || (visible.size < 2 && wasAtTop === atTop)) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    selectActive();
  });
}, { passive: true });

// On compact screens Safari may lack view timelines. Seek paused effects
// directly from the actual scroll position, including momentum and reversal.
function compactSequence(figure: HTMLElement) {
  const effects: Animation[] = [];
  const add = (el: Element, keyframes: Keyframe[], start = 0, end = 1) => {
    const effect = el.animate(keyframes, {
      duration: (end - start) * 1000, delay: start * 1000, fill: 'both', easing: 'ease-in-out',
    });
    effect.pause();
    effects.push(effect);
  };
  const first = figure.dataset.plate === 'files';
  add(figure, [{ opacity: 0 }, { opacity: 1 }], 0, first ? .42 : .6);
  figure.querySelectorAll<HTMLElement>('[data-depth]').forEach(el => {
    const layer = Number(el.dataset.depth);
    const offset = ['-5%, 4%', '4%, -2%', '-3%, -6%'][layer];
    add(el, [
      { transform: `translate(${offset}) scale(.94,.88)`, transformOrigin: 'center', opacity: .28 },
      { transform: 'none', transformOrigin: 'center', opacity: 1 },
    ], layer * .11, .78 + layer * .11);
  });
  figure.querySelectorAll('[data-callout], .matrix-nodes').forEach((el, i) =>
    add(el, [{ opacity: 0 }, { opacity: 1 }], .42 + i * .06, 1));
  for (const selector of ['.matrix-column', '.task-record']) {
    const groups = figure.querySelectorAll(selector);
    groups.forEach((el, i) => {
      const start = .45 * i / groups.length;
      const transform = selector === '.matrix-column' ? 'scaleX(.08)' : 'translateX(-12px)';
      add(el, [
        { opacity: 0, transform, transformBox: 'fill-box', transformOrigin: 'center' },
        { opacity: 1, transform: 'none', transformBox: 'fill-box', transformOrigin: 'center' },
      ], start, start + .55);
    });
  }
  const strokes = figure.querySelectorAll('.matrix-trace, .curve-axes path, .ink-curve');
  strokes.forEach((el, i) => {
    const start = el.closest('.curve-axes') ? 0 : .28 * i / strokes.length;
    add(el, [{ strokeDasharray: '1', strokeDashoffset: 1 }, { strokeDasharray: '1', strokeDashoffset: 0 }], start, start + .72);
  });
  let previous = -1;
  return {
    figure, first,
    seek(progress: number) {
      const time = Math.round(1000 * Math.max(0, Math.min(1, progress)));
      if (time === previous) return;
      previous = time;
      for (const effect of effects) effect.currentTime = time;
    },
    dispose() { for (const effect of effects) effect.cancel(); },
  };
}

function syncCompactMotion() {
  let sequences = figures.map(compactSequence);
  let pendingFrame = 0;
  function paint() {
    pendingFrame = 0;
    const height = document.documentElement.clientHeight;
    const y = Math.max(0, scrollY);
    const remaining = document.documentElement.scrollHeight - height - y;
    const progress = sequences.map(({ figure, first }) => {
      const box = figure.getBoundingClientRect();
      const travel = Math.min(height * .46, box.height * 2.25);
      const entry = (height - box.top) / travel;
      if (first) return Math.min(y / (height * .21), (height - box.top) / (height * .32));
      // The final diagram can reach the footer before it reaches mid-screen.
      return Math.max(entry, 1 - remaining / travel);
    });
    sequences.forEach((sequence, i) => sequence.seek(progress[i]));
  }
  function requestPaint() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(paint);
  }
  const observer = new ResizeObserver(requestPaint);
  observer.observe(document.querySelector('.process-main')!);
  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('resize', requestPaint);
  window.visualViewport?.addEventListener('resize', requestPaint);
  paint();
  return () => {
    observer.disconnect();
    window.removeEventListener('scroll', requestPaint);
    window.removeEventListener('resize', requestPaint);
    window.visualViewport?.removeEventListener('resize', requestPaint);
    cancelAnimationFrame(pendingFrame);
    sequences.forEach(sequence => sequence.dispose());
    sequences = [];
  };
}
let stopCompact: (() => void) | undefined;
function configureCompactMotion() {
  stopCompact?.();
  stopCompact = !desktop.matches && motion.matches ? syncCompactMotion() : undefined;
}
desktop.addEventListener('change', configureCompactMotion);
motion.addEventListener('change', configureCompactMotion);
configureCompactMotion();
