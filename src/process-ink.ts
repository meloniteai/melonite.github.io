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
  figures.forEach(el => el.classList.toggle('is-active', el === active));
}

// Reuse the exact curve and one return path. Their scroll reveals stay on
// the originals, with a separate, short accent passing along the same line.
for (const selector of ['.ink-curve', '[data-plate="tools"] .matrix-trace']) {
  const path = document.querySelector<SVGPathElement>(selector);
  if (!path) continue;
  const signal = path.cloneNode(false) as SVGPathElement;
  signal.setAttribute('class', 'signal');
  signal.setAttribute('stroke', '#397d7c');
  signal.removeAttribute('style');
  if (selector === '.ink-curve') {
    path.after(signal);
  } else {
    const track = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    track.classList.add('signal-track');
    track.append(signal);
    path.after(track);
  }
}

// Independent scale moves the ink by a few pixels within its own plane.
// The scroll timeline still owns transform and opacity, including in reverse.
const desktop = matchMedia('(min-width: 850px) and (min-height: 620px)');
const grain: Animation[] = [];
function updateGrain(active: HTMLElement | undefined | null) {
  const running = desktop.matches && window.scrollY > 1 && active?.dataset.plate === 'files';
  if (!running) {
    for (const cycle of grain.splice(0)) cycle.cancel();
  } else if (!grain.length) {
    active.querySelectorAll('canvas').forEach((plane, index) => {
      grain.push(plane.animate([{ scale: '.988 1.015' }, { scale: '1.012 .985' }], {
        duration: 2450, delay: -1630 * index, direction: 'alternate',
        easing: 'ease-in-out', iterations: Infinity,
      }));
    });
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
