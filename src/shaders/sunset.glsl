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

// Lift the lower wash behind the taller roofs. The existing copy mask,
// cloud highlights and glass reflection stay above these soft overlaps.
vec3 horizonWash(vec2 p, vec3 air) {
  float depth = p.y + .33 * smoothstep(.04, .86, p.x);
  float amount = smoothstep(.38, .67, depth) * smoothstep(.24, .42, p.y);
  vec3 cream = vec3(255., 253., 242.);
  vec3 ice = vec3(224., 243., 253.);
  vec3 ocean = vec3(8., 100., 170.);
  vec3 glass = vec3(146., 208., 204.);
  vec3 cyan = vec3(47., 173., 218.);
  vec3 lowLight = mix(cream, vec3(216., 243., 239.), smoothstep(.68, .95, p.y));
  vec3 wash = mix(lowLight, glass, smoothstep(.06, .57, p.x));
  wash = mix(wash, ice, .84 * mist(p, vec2(.045, .61), vec2(.17, .11), -.44));
  wash = mix(wash, ocean, .48 * mist(p, vec2(.085, .786), vec2(.15, .129), -.62));
  wash = mix(wash, cyan, .59 * mist(p, vec2(.66, .465), vec2(.22, .136), -.38));
  wash = mix(wash, glass, .68 * mist(p, vec2(.269, .617), vec2(.203, .146), -.53));
  wash = mix(wash, ice, .88 * mist(p, vec2(.332, .498), vec2(.135, .21), .68));
  // Keep a pale reflection through the middle, with deeper blue
  // beside the spire and a softer cyan shoulder above it.
  vec3 field = mix(air, wash, amount);
  field = mix(field, cyan, .44 * mist(p, vec2(.79, .19), vec2(.24, .19), -.18));
  return mix(field, ocean, .47 * mist(p, vec2(.51, .388), vec2(.225, .166), -.43));
}

// Daylight sampled in sRGB. Static, overlapping falloffs soften the haze
// without introducing contours, moving noise or repeated cloud shapes.
vec3 daytimeSky(vec2 p) {
  vec3 air = mix(vec3(157., 207., 211.), vec3(233., 248., 246.),
                 smoothstep(.1, .92, p.y));
  air += vec3(-3., 4., 0.) * smoothstep(.04, .4, p.y) * (1. - smoothstep(.4, .8, p.y));
  air = mix(air, vec3(225., 240., 242.), .24 * (1. - smoothstep(.135, .345, p.y)));
  air = horizonWash(p, air);
  float haze = .27 * mist(p, vec2(.27, .133), vec2(.072, .047), -.36)
             + .18 * mist(p, vec2(.332, .101), vec2(.056, .065), .17)
             + .39 * mist(p, vec2(.054, .263), vec2(.115, .069), .22)
             + .22 * mist(p, vec2(.155, .306), vec2(.08, .045), -.12)
             + .33 * mist(p, vec2(.46, .247), vec2(.086, .059), .24)
             + .22 * mist(p, vec2(.548, .284), vec2(.072, .045), -.32)
             + .14 * mist(p, vec2(.419, .195), vec2(.053, .052), -.4)
             + .28 * mist(p, vec2(.286, .47), vec2(.083, .086), -.3)
             + .19 * mist(p, vec2(.226, .422), vec2(.096, .043), .39)
             + .17 * mist(p, vec2(.813, .164), vec2(.097, .053), -.18)
             + .34 * mist(p, vec2(.855, .182), vec2(.065, .052), -.32)
             + .19 * mist(p, vec2(.915, .158), vec2(.049, .035), .16)
             + .12 * mist(p, vec2(.871, .215), vec2(.082, .027), -.08);
  return mix(air, vec3(249., 253., 255.), haze);
}

// Soft, tapered reflections at different angles. Deepen the existing
// pigment in the troughs and scatter white light over the raised folds.
vec3 glassLight(vec2 p, vec3 field) {
  float shade = .22 * mist(p, vec2(.23, .21), vec2(.27, .098), -1.04)
              + .29 * mist(p, vec2(.53, .348), vec2(.36, .154), -.86)
              + .12 * mist(p, vec2(.106, .69), vec2(.16, .076), -1.21);
  float sheen = .48 * mist(p, vec2(.32, .296), vec2(.34, .125), -1.16)
              + .23 * mist(p, vec2(.71, .315), vec2(.235, .062), -.72)
              + .41 * mist(p, vec2(.44, .53), vec2(.38, .11), -.94)
              + .19 * mist(p, vec2(.08, .51), vec2(.19, .24), -.42);
  vec3 pigment = vec3(255.) - field;
  vec3 shadow = field - shade * min(1.85 * pigment, field * .92);
  return mix(shadow, vec3(255.), sheen);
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

// Sky samples from assets/inspo/97e829ce06133233f550935cd7b4652e.jpg.
// Warm accents are sampled from assets/inspo/sunset-warm-detail.png. The blue
// sky transitions through turquoise, cream and gold into a muted coral horizon.
// Facade paper uses a weaker tint to keep the city white.
vec3 sunsetPaper(float surfaceStrength) {
  vec2 uv = clamp(gl_FragCoord.xy / uSkyResolution, 0.0, 1.0);
  float down = 1.0 - uv.y;
  if (uBlueStudy) {
    vec2 skyPoint = vec2(studyX(uv.x), down);
    vec3 field = daytimeSky(skyPoint);
    vec3 color = (glassLight(skyPoint, field) + photographicGrain(uv)) / 255.0;
    float sides = smoothstep(0.0, 0.26, uv.x) * smoothstep(0.0, 0.11, 1.0 - uv.x);
    if (uCopyBounds.x > 0.0) {
      sides = wrapCoverage(uv) * smoothstep(0.0, 0.11, 1.0 - studyX(uv.x));
    }
    float edges = sides * smoothstep(0.0, 0.14, down) * smoothstep(0.0, 0.13, uv.y);
    return mix(vec3(1.0), color, edges * surfaceStrength);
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
