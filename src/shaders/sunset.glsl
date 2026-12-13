uniform vec2 uSkyResolution;
uniform vec2 uSkyViewport;
uniform float uSkyStrength;
uniform float uSkyExpanded;
uniform float uSkyTime;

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

// Sky samples from assets/inspo/97e829ce06133233f550935cd7b4652e.jpg.
// Warm accents are sampled from assets/inspo/sunset-warm-detail.png. The blue
// sky transitions through turquoise, cream and gold into a muted coral horizon.
// Facade paper uses a weaker tint to keep the city white.
vec3 sunsetPaper(float surfaceStrength) {
  vec2 uv = clamp(gl_FragCoord.xy / uSkyResolution, 0.0, 1.0);
  float down = 1.0 - uv.y;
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
