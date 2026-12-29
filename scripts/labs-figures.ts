// Soft graphite forms with a few edges held in focus.
function plate(id: string, drawing: string): string {
  return `<svg class="labs-figure" viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <filter id="${id}-haze" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="8"/>
      </filter>
      <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="1.8"/>
      </filter>
      <linearGradient id="${id}-ink" x1="0" y1="1" x2=".85" y2=".1">
        <stop stop-color="#fff" stop-opacity=".15"/>
        <stop offset=".55" stop-color="#777"/>
        <stop offset="1" stop-color="#151515"/>
      </linearGradient>
      <filter id="${id}-film" filterUnits="userSpaceOnUse" x="-3" y="-3" width="126" height="126" color-interpolation-filters="sRGB">
        <!-- Green ink fades to pale paper, with shadows just above the footer tone. -->
        <feComponentTransfer in="SourceGraphic" result="ink">
          <feFuncR type="table" tableValues="0.152 0.290 0.492 0.726 0.976"/>
          <feFuncG type="table" tableValues="0.216 0.386 0.588 0.798 0.992"/>
          <feFuncB type="table" tableValues="0.180 0.330 0.532 0.758 0.980"/>
        </feComponentTransfer>
        <feOffset in="ink" dx="1" dy="-.45"/>
        <feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1" result="red"/>
        <feOffset in="ink" dx="-1" dy=".45"/>
        <feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="cyan"/>
        <feBlend in="red" in2="cyan" mode="screen" result="split"/>
        <feComposite in="ink" in2="split" operator="arithmetic" k2=".62" k3=".38" result="exposure"/>
        <feTurbulence type="fractalNoise" baseFrequency=".83" seed="${id.length}"/>
        <feColorMatrix values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="grain"/>
        <feComposite in="exposure" in2="grain" operator="arithmetic" k2="1" k3=".23" k4="-.115"/>
      </filter>
      <filter id="${id}-motion" filterUnits="userSpaceOnUse" x="-36" y="-12" width="192" height="144" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="8 .85"/>
        <feOffset dx="-6" result="trail"/>
        <feComposite in="SourceGraphic" in2="trail" operator="arithmetic" k2=".42" k3=".58"/>
      </filter>
      <filter id="${id}-burn"><feGaussianBlur stdDeviation="3.5"/></filter>
    </defs>
    <g filter="url(#${id}-film)">
      <rect x="-4" y="-4" width="128" height="128" fill="#f5f5f5"/>
      <g filter="url(#${id}-motion)">${drawing}</g>
      <path d="M-1 0Q53 -6 121 0Q126 42 120 121Q79 126 0 120Q-6 75 -1 0Z"
        fill="none" stroke="#261811" stroke-width="7" opacity=".25" filter="url(#${id}-burn)"/>
    </g>
  </svg>`;
}

export const trend = plate('trend', `
  <defs>
    <path id="swell" d="M-16 104C29 105 24 47 59 60S88 35 134 1"/>
  </defs>
  <g fill="none" stroke="url(#trend-ink)">
    <use href="#swell" y="11" stroke-width="30" filter="url(#trend-haze)"/>
    <use href="#swell" stroke-width="6" filter="url(#trend-soft)"/>
    <use href="#swell" y="-3" stroke-width="1.2"/>
  </g>
  <path d="M-10 100Q33 38 58 58T131 5" fill="none" stroke="white" stroke-width="6" filter="url(#trend-soft)"/>`);

export const puzzle = plate('puzzle', `
  <defs>
    <path id="fold" d="M-14 0H60V37C60 50 31 42 31 64C31 85 60 72 60 88V135H-14Z"/>
  </defs>
  <g transform="rotate(32 60 60)">
    <use href="#fold" x="-5" fill="url(#puzzle-ink)" filter="url(#puzzle-soft)"/>
    <use href="#fold" x="-14" fill="#111" opacity=".48" filter="url(#puzzle-haze)"/>
    <path d="M69 -10V43C69 57 41 48 41 65S69 69 69 87V135H146V-10Z" fill="url(#puzzle-ink)" transform="rotate(180 88 60)" opacity=".2" filter="url(#puzzle-haze)"/>
    <path d="M65 -10V39C65 56 39 47 39 64S65 68 65 87V135H142V-10Z" fill="url(#puzzle-ink)" filter="url(#puzzle-haze)"/>
    <circle cx="54" cy="64" r="11" fill="#222" filter="url(#puzzle-soft)"/>
  </g>`);

export const scorecard = plate('score', `
  <g transform="rotate(-14 60 60)">
    <g fill="#444" filter="url(#score-haze)">
      <ellipse cx="35" cy="32" rx="41" ry="11"/>
      <ellipse cx="67" cy="60" rx="55" ry="13"/>
      <ellipse cx="19" cy="88" rx="37" ry="10"/>
    </g>
    <g fill="url(#score-ink)" filter="url(#score-soft)">
      <rect x="-18" y="24" width="82" height="13"/>
      <rect x="-8" y="52" width="101" height="13"/>
      <rect x="-18" y="80" width="64" height="13"/>
    </g>
    <path d="M64 24v13M93 52v13M46 80v13" stroke="white" stroke-width="1.2"/>
  </g>`);
