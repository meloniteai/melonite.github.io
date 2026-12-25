uniform vec3 uPagePaper;
uniform vec2 uSkyResolution;
uniform vec2 uSkyViewport;
uniform float uSkyStrength;
uniform bool uBlueStudy;
uniform float uSkyExpanded;
uniform float uSkyTime;
uniform vec3 uCopyBounds;

// Keep the original right-hand field fixed in height-relative coordinates.
float studyX(float x) {
  return uCopyBounds.x > 0.0 ? 1.0 - (1.0 - x) * uSkyViewport.x / (1.55 * uSkyViewport.y) : x;
}

// Open a small curved shoulder above the title and a longer wedge below.
float wrapCoverage(vec2 uv) {
  float down = 1.0 - uv.y;
  float x = uv.x;
  // A soft elliptical falloff follows the actual copy dimensions. The
  // lower arc stretches farther west, while the upper edge rolls away.
  float mid = (uCopyBounds.y + uCopyBounds.z) * .5;
  float halfHeight = (uCopyBounds.z - uCopyBounds.y) * .5;
  float side = (x - uCopyBounds.x) / .155;
  float vertical = (abs(down - mid) - halfHeight) / .205;
  float radius = length(max(vec2(side, vertical), 0.0))
    + min(max(side, vertical), 0.0);
  float halo = smoothstep(-.58, .86, radius);
  float upper = smoothstep(.28, .51, x + .28 * down);
  float west = mix(.91, uCopyBounds.z - .06, pow(min(x / .44, 1.0), 1.42));
  float lower = smoothstep(west - .05, west + .105, down);
  float sweep = mix(upper, 1.0, lower);
  return halo * sweep * smoothstep(.005, .16, x);
}

// PCG permutation of an integer pixel index avoids directional sine bands.
float filmGrain(uvec2 pixel) {
  uint index = pixel.x + pixel.y * uint(uSkyResolution.x);
  uint state = index * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return float((word >> 22u) ^ word) / 4294967296.0 - 0.5;
}

float skyGrainHash(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

// Interpolate neighboring grains so drifting remains smooth at subpixel speeds.
float skyGrain(vec2 point) {
  vec2 cell = floor(point);
  vec2 blend = fract(point);
  blend = blend * blend * (3.0 - 2.0 * blend);
  return mix(
    mix(skyGrainHash(cell), skyGrainHash(cell + vec2(1.0, 0.0)), blend.x),
    mix(skyGrainHash(cell + vec2(0.0, 1.0)), skyGrainHash(cell + vec2(1.0)), blend.x),
    blend.y
  );
}

// Combine independent pixel grain with softer clusters in CSS pixels.
// A rotated sampling grid keeps the clusters off the display axes.
float photographicGrain(vec2 uv) {
  vec2 point = mat2(.8, .6, -.6, .8) * (uv * uSkyViewport);
  float fine = filmGrain(uvec2(gl_FragCoord.xy));
  float medium = skyGrain(point / .94) - .5;
  float soft = skyGrain(point / 2.12 + vec2(39., 17.)) - .5;
  return 33. * fine + 31. * medium + 15. * soft;
}

// Cropped towers and the Empire State spire dissolve into the page together.
float skylineTopFade(float down) {
  return pow(smoothstep(0.0, 0.30, down), 0.85);
}

// Previous palette retained for the local comparison.
vec3 eveningSky(vec2 p) {
  // Sampled from the reference in sRGB. Lift the horizon on the right
  // so the darker tones remain visible above the high roofs.
  float across = smoothstep(0.04, 0.95, p.x);
  float depth = p.y / mix(0.86, 0.39, across);
  vec3 high = mix(vec3(211.,222.,220.), vec3(190.,221.,232.), across);
  vec3 mid = mix(vec3(239.,224.,208.), vec3(156.,186.,207.), across);
  vec3 low = mix(vec3(248.,215.,178.), vec3(133.,124.,140.), across);
  vec3 field = mix(high, mid, smoothstep(0.12, 0.66, depth));
  field = mix(field, low, smoothstep(0.51, 0.94, depth));
  return field;
}

float mist(vec2 point, vec2 center, vec2 spread, float slope) {
  vec2 delta = point - center;
  delta.y -= slope * delta.x;
  delta /= spread;
  return exp(-dot(delta, delta));
}

// The luminous strokes share a direction, but the leading and trailing
// edges have different diffusion. Add the defocus variance across the
// stroke analytically so even the narrow tips retain a soft edge.
float smear(vec2 q, vec2 start, vec2 end, vec2 widths, float bend) {
  float t = (q.x - start.x) / (end.x - start.x);
  float y = q.y - mix(start.y, end.y, t) - bend * t * (1.0 - t);
  float spread = mix(widths.x, widths.y, smoothstep(-.062, .062, y));
  float taper = smoothstep(-.12, .38, t) * (1.0 - smoothstep(.54, 1.13, t));
  float width = spread * (.38 + .7 * taper);
  float variance = width * width + .038 * .038;
  float density = sqrt(width * width / variance);
  float ends = smoothstep(-.22, .22, t) * (1.0 - smoothstep(.57, 1.19, t));
  return exp(-y * y / variance) * mix(.69, 1., density) * ends;
}

vec3 daytimeSky(vec2 p) {
  // Broad, local distortions break the reflected edges without pixel noise.
  vec2 q = p;
  q.y += .018 * mist(p, vec2(.38, .19), vec2(.14, .125), .27)
       - .026 * mist(p, vec2(.59, .302), vec2(.18, .076), .68)
       + .011 * mist(p, vec2(.33, .46), vec2(.105, .084), .93);
  q.x += .051 * mist(p, vec2(.52, .37), vec2(.16, .12), .51)
       - .033 * mist(p, vec2(.26, .265), vec2(.12, .065), .82);

  vec3 forest = vec3(4., 74., 47.);
  vec3 green = vec3(18., 175., 91.);
  vec3 mint = vec3(122., 205., 175.);
  vec3 lime = vec3(227., 232., 74.);
  vec3 milk = vec3(244., 244., 224.);
  vec3 field = mix(green, forest, .87 * mist(q, vec2(.155,.36), vec2(.27,.19), .81));
  field = mix(field, vec3(5.,129.,91.), .82 * mist(q, vec2(.57,.48), vec2(.21,.17), .24));
  field = mix(field, mint, .73 * mist(q, vec2(.23,.16), vec2(.22,.073), .47));
  field = mix(field, lime, .9 * mist(q, vec2(.89,.342), vec2(.24,.17), .43));
  field = mix(field, lime, .81 * mist(q, vec2(.87,.052), vec2(.16,.057), .62));
  field = mix(field, vec3(161.,216.,87.), .69 * mist(q, vec2(.49,.367), vec2(.24,.095), .91));

  // A diffuse bank on the right dissolves into a split, cooler white wake.
  field = mix(field, milk, .88 * mist(q, vec2(.83,.167), vec2(.316,.155), .81));
  field = mix(field, vec3(212.,233.,230.), .81 * mist(q, vec2(.54,.232), vec2(.43,.123), .51));
  float upper = smear(q, vec2(.124,.033), vec2(.96,.395), vec2(.024,.075), -.038);
  field = mix(field, vec3(213.,230.,227.), .79 * upper);
  float lower = smear(q, vec2(.058,.092), vec2(.67,.429), vec2(.077,.034), .058);
  float split = mist(q, vec2(.466,.285), vec2(.14,.042), .44);
  field = mix(field, milk, .85 * lower * (1. - .62 * split));
  field = mix(field, vec3(230.,239.,232.), .65 * mist(p, vec2(.29,.197), vec2(.178,.078), .94));
  field = mix(field, lime, .64 * mist(q, vec2(.858,.297), vec2(.128,.08), .57));
  field = mix(field, mint, .37 * smear(q, vec2(.19,.143), vec2(.55,.303), vec2(.015,.027), -.045));

  // A separate short glancing reflection with a lime fringe and a frayed tip.
  field = mix(field, lime, .49 * mist(q, vec2(.232,.433), vec2(.128,.067), .56));
  vec2 tail = mix(p, q, .38);
  float flash = smear(tail, vec2(.133,.378), vec2(.425,.486), vec2(.022,.047), -.017);
  field = mix(field, milk, .84 * flash);
  field = mix(field, green, .34 * mist(p, vec2(.368,.479), vec2(.088,.062), .83));
  field = mix(field, vec3(216.,242.,234.), .65 * smear(tail, vec2(.219,.429), vec2(.571,.668), vec2(.025,.033), -.036));
  field = mix(field, green, .5 * mist(p, vec2(.18,.527), vec2(.135,.069), .45));
  field = mix(field, mint, .74 * mist(p, vec2(.13,.7), vec2(.31,.19), .43));

  vec3 aqua = vec3(94.,203.,208.);
  vec3 ice = vec3(181.,222.,249.);
  vec3 ocean = vec3(32.,125.,178.);
  float trough = smear(q, vec2(.355,.063), vec2(.687,.262), vec2(.046,.018), .046);
  vec3 blue = mix(aqua, ocean, .76 * trough);
  blue = mix(blue, ice, .91 * mist(tail, vec2(.544,.246), vec2(.19,.058), .42));
  field = mix(field, blue, .87 * mist(q, vec2(.535,.197), vec2(.22,.105), .53));
  vec3 reflection = mix(ice, aqua, .84 * mist(q, vec2(.205,.57), vec2(.18,.091), .45));
  reflection = mix(reflection, ocean, .54 * mist(tail, vec2(.19,.58), vec2(.11,.046), .62));
  field = mix(field, reflection, .65 * mist(tail, vec2(.15,.609), vec2(.18,.111), .46));
  field = mix(field, milk, .66 * smoothstep(.55,.94,p.y));
  float darkGreen = (1. - smoothstep(130., 173., field.g)) * mist(p, vec2(.28,.326), vec2(.17,.083), .66);
  field = mix(field, mint, .19 * darkGreen);
  return mix(field, vec3(255.), .79 * (1.0 - smoothstep(-.05,.28,p.x)));
}

// Small gaps in the ink expose only white paper. Coordinates stay fixed
// to the print, independent of animation time and drawing-buffer scale.
float paperFlecks(vec2 uv, vec2 p) {
  vec2 px = mat2(.8, .6, -.6, .8) * (uv * uSkyViewport);
  // Follow the direction of the wash. Uneven bristle contact breaks up
  // both sides of each imprint, leaving open stretches of coloured ink.
  vec2 brush = vec2(p.x, p.y - .56 * p.x);
  float drag = skyGrain(brush * vec2(12., 47.)) - .5;
  float tooth = skyGrain(brush * vec2(58., 146.)) - .5;
  vec2 q = p + vec2(.021, .066) * drag + vec2(.012, .026) * tooth;
  // Keep the overlapping tails intact at the right-hand wash.
  float rightWash = smoothstep(.53, .62, p.x);
  float load = mix(.64, 1.06, rightWash) * mist(q, vec2(.32,.196), vec2(.165,.092), .59)
             + mix(.26, .44, rightWash) * mist(q, vec2(.481,.273), vec2(.112,.041), .33)
             + mix(.63, .89, rightWash) * mist(q, vec2(.217,.418), vec2(.097,.069), .84)
             + mix(.29, .48, rightWash) * mist(q, vec2(.338,.458), vec2(.113,.031), .46)
             + .7 * mist(q, vec2(.799,.168), vec2(.145,.102), .88)
             + .44 * mist(q, vec2(.08,.616), vec2(.13,.091), .39);
  load *= 1. - .43 * mist(q, vec2(.416,.207), vec2(.116,.021), .61);
  float pressure = smoothstep(.025, 1.03, load * (1. + .59 * drag + .48 * tooth));
  pressure *= 1. - .18 * smoothstep(.4, 1., pressure);
  float density = mix(.038, 1., sqrt(pressure)) + .08 * skyGrain(px / 12.);
  float aa = .5 * uSkyViewport.x / uSkyResolution.x;
  float spacing = 1.19;
  vec2 grid = px / spacing;
  vec2 base = floor(grid - .5);
  float inkGap = 0.;
  for (int i = 0; i < 4; ++i) {
    vec2 cell = base + vec2(i % 2, i / 2);
    uvec3 seed = uvec3(ivec3(cell, 73));
    seed = seed * 1664525u + 1013904223u;
    seed += seed.yzx * seed.zxy;
    seed ^= seed >> 16u;
    seed += seed.yzx * seed.zxy;
    vec3 random = vec3(seed & 65535u) / 65536.;
    float radius = mix(.22, .49, float(seed.x >> 16u) / 65536.) + .49 * pressure;
    float distancePx = length(grid - cell - random.xy) * spacing;
    float dotAlpha = 1. - smoothstep(radius - aa, radius + aa, distancePx);
    // Outside every brush footprint, keep a stable 14.7% of the background dots.
    if (pressure == 0. && (seed.y >> 16u) >= 9634u) continue;
    inkGap += (1. - inkGap) * step(random.z, density) * dotAlpha;
  }
  return inkGap;
}

// Sky samples from assets/inspo/97e829ce06133233f550935cd7b4652e.jpg.
// Warm accents are sampled from assets/inspo/sunset-warm-detail.png. The blue
// sky transitions through turquoise, cream and gold into a muted coral horizon.
// Facade paper uses a weaker tint to keep the city white.
vec3 sunsetPaper(float surfaceStrength) {
  vec2 uv = clamp(gl_FragCoord.xy / uSkyResolution, 0.0, 1.0);
  float down = 1.0 - uv.y;
  if (uBlueStudy) {
    vec2 skyPoint = vec2(studyX(uv.x), down);
    // Integrate along the exposure before applying the white copy mask.
    vec2 drift = vec2(.049, .029);
    vec3 color = (.25 * daytimeSky(skyPoint - drift)
                + .50 * daytimeSky(skyPoint)
                + .25 * daytimeSky(skyPoint + drift)) / 255.0;
    float sides = smoothstep(0.0, 0.26, uv.x) * smoothstep(0.0, 0.11, 1.0 - uv.x);
    if (uCopyBounds.x > 0.0) {
      sides = wrapCoverage(uv) * smoothstep(0.0, 0.11, 1.0 - studyX(uv.x));
    }
    float edges = sides * smoothstep(0.0, 0.14, down) * smoothstep(0.0, 0.13, uv.y);
    if (surfaceStrength > .5) {
      color = mix(color, vec3(1.), .30);
      color += .65 * photographicGrain(uv) / 255.;
    }
    color = mix(color, vec3(1.), paperFlecks(uv, skyPoint));
    return mix(uPagePaper, color, edges * surfaceStrength);
  }
  vec3 upperBlue = vec3(103.0, 128.0, 188.0) / 255.0;
  vec3 middleBlue = vec3(132.0, 156.0, 208.0) / 255.0;
  vec3 paleBlue = vec3(173.0, 188.0, 220.0) / 255.0;
  vec3 blueHaze = vec3(202.0, 204.0, 212.0) / 255.0;
  vec3 cream = vec3(255.0, 232.0, 197.0) / 255.0;
  vec3 gold = vec3(255.0, 226.0, 162.0) / 255.0;
  vec3 apricot = vec3(250.0, 176.0, 129.0) / 255.0;
  vec3 coral = vec3(198.0, 150.0, 131.0) / 255.0;

  // The reference is slightly warmer toward the right, with a long, gradual
  // blue-to-pale-blue transition instead of broad pink bands in mid-sky.
  float horizon = clamp(down + 0.035 * (uv.x - 0.5), 0.0, 1.0);
  vec3 sky = mix(upperBlue, middleBlue, smoothstep(0.03, 0.43, horizon));
  sky = mix(sky, paleBlue, smoothstep(0.40, 0.65, horizon));
  sky = mix(sky, blueHaze, smoothstep(0.60, 0.72, horizon));
  sky = mix(sky, cream, smoothstep(0.64, 0.77, horizon));
  sky = mix(sky, gold, smoothstep(0.73, 0.84, horizon));
  sky = mix(sky, apricot, smoothstep(0.80, 0.91, horizon));
  sky = mix(sky, coral, smoothstep(0.89, 0.98, horizon));

  // Turquoise bridges the warm horizon and cool blue above across both halves.
  // Keep the highest sky blue and taper out before the warm sunset colors.
  vec3 turquoise = vec3(90.0, 174.0, 174.0) / 255.0;
  // Give the open left sky a longer blue-to-turquoise blend, tapering the
  // adjustment away across the central tower to preserve the right sky.
  float leftSky = 1.0 - smoothstep(0.30, 0.56, uv.x);
  vec2 turquoiseTransition = mix(vec2(0.20, 0.42), vec2(0.08, 0.50), leftSky);
  float turquoiseBand = smoothstep(turquoiseTransition.x, turquoiseTransition.y, horizon)
    * (1.0 - smoothstep(0.55, 0.74, horizon));
  sky = mix(sky, turquoise, turquoiseBand * 0.55);

  // Keep the pale paper on the buildings independent of the sky texture.
  vec2 glow = (uv - vec2(mix(0.5, 0.38, uSkyExpanded), 0.55)) / vec2(0.86, 0.84);
  float atmosphere = exp(-dot(glow, glow) * 0.25);
  float bottomFade = 1.0 - smoothstep(0.90, 1.0, down);
  if (surfaceStrength < 0.5) {
    float sides = smoothstep(0.0, 0.12, uv.x) * (1.0 - smoothstep(0.88, 1.0, uv.x));
    float edgeFade = min(skylineTopFade(down), pow(sides, 0.85)) * pow(bottomFade, 0.85);
    return mix(vec3(1.0), sky, uSkyStrength * surfaceStrength * edgeFade * atmosphere);
  }

  // A dense field feathers into the white page. Narrow the left fade near
  // the horizon so the last sliver of sunset above the low roofs stays warm.
  float leftWidth = mix(0.25, 0.12, down);
  float sides = smoothstep(0.0, leftWidth, uv.x) * smoothstep(0.0, 0.26, 1.0 - uv.x);
  float coverage = sides * smoothstep(0.0, 0.37, down) * bottomFade * atmosphere;
  float density = uSkyStrength * 1.72 * coverage;

  // Fine, isotropic grains thin out gradually with the pigment. Sample in
  // CSS pixels so the grain keeps its size on Retina displays and in exports.
  vec2 point = uv * uSkyViewport;
  float fine = skyGrain(point / 0.72 + uSkyTime * vec2(0.42, 0.18));
  float soft = skyGrain(point / 1.68 + uSkyTime * vec2(-0.12, 0.09) + vec2(73.1, 19.7));
  float grain = mix(fine, soft, 0.21) - 0.5;
  return mix(vec3(1.0), sky, density) + grain * 0.10 * sqrt(coverage);
}
