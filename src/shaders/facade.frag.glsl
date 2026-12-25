uniform sampler2D uType;
uniform sampler2D uRowWidths;
uniform float uInk;
uniform float uFadeStart;
uniform float uFadeEnd;
uniform float uFadePower;
uniform float uEdgeShade;
uniform float uRows;
uniform float uSeed;
uniform float uScroll;
uniform float uTypeWidth;
uniform float uMotionScale;
uniform bool uClipToPoster;
uniform float uClipMinX;
varying vec2 vUv;
varying vec2 vPoster;
varying float vInkFloor;

float hash(float value) {
  return fract(sin(value * 127.1 + uSeed * 311.7) * 43758.5453);
}

void main() {
  if (uClipToPoster && (vPoster.x < uClipMinX || vPoster.x > 1.0 || vPoster.y < 0.0 || vPoster.y > 1.0)) discard;
  float down = 1.0 - vUv.y;
  float row = floor(down * uRows);
  // Each entire row advances along its own wall plane. Slightly different
  // rates make the paragraphs feel alive without moving the building mesh.
  float rowSpeed = mix(0.65, 1.15, hash(row + 19.0));
  float rowWidth = texture(uRowWidths, vec2(0.5, (row + 0.5) / ceil(uRows))).r;
  float alongRow = vUv.x + uScroll * rowSpeed * uMotionScale / uTypeWidth;
  vec2 typeUv = vec2(mod(alongRow, rowWidth), vUv.y);
  // Explicit original gradients prevent the row-to-row UV discontinuity from
  // blurring glyphs, including where each single-spaced line repeats.
  float printedType = 1.0 - textureGrad(uType, typeUv, dFdx(vUv), dFdy(vUv)).r;

  // Preserve the hairline antenna at compact sizes. All broad building faces
  // have a zero floor and are described exclusively by the paragraph glyphs.
  float glyph = max(printedType, vInkFloor);
  float haze = 1.0 - smoothstep(uFadeStart, uFadeEnd, down);
  haze = pow(haze, uFadePower);

  // Slight, deterministic differences in ink between lines evoke printed type.
  // The buildings remain white paper with black type. A trace of sky color
  // unifies their overlapping faces while the open sky carries the full wash.
  float lineInk = mix(0.79, 1.0, hash(row));
  float edge = mix(1.0, 0.72 + 0.28 * vUv.x, uEdgeShade);
  float streetHaze = 1.0 - smoothstep(0.88, 0.986, vPoster.y);
  // Bring the ink back sooner than the sky pigment, keeping the feather subtle.
  float topFade = pow(skylineTopFade(1.0 - gl_FragCoord.y / uSkyResolution.y), 0.70);
  float ink = clamp(glyph * uInk * haze * lineInk * edge * streetHaze, 0.0, 1.0) * topFade;
  if (uBlueStudy) {
    float x = gl_FragCoord.x / uSkyResolution.x;
    float sides = smoothstep(0.01, 0.46, x) * smoothstep(0.0, 0.08, 1.0 - x);
    if (uCopyBounds.x > 0.0) {
      // Let the light sky approach the words before any printed wall does.
      vec2 uv = gl_FragCoord.xy / uSkyResolution;
      float clearance = length(max(vec2((x - uCopyBounds.x) * uSkyViewport.x,
        (1.0 - uv.y - uCopyBounds.z) * uSkyViewport.y), 0.0));
      sides = smoothstep(0.0, 23.0, clearance) * wrapCoverage(uv) *
        smoothstep(0.0, .08, 1.0 - studyX(x)) * mix(.72, 1.0, smoothstep(.14, .66, x));
    }
    gl_FragColor = vec4(uPagePaper * (1.0 - ink * sides), 1.0);
  } else {
    gl_FragColor = vec4(sunsetPaper(0.10) * (1.0 - ink), 1.0);
  }
}
