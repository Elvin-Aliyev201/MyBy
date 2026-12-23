/**
 * GLSL for the parts that need crisp, resolution-independent shapes:
 *  - the glowing eyes (SDF pill ↔ happy crescent morph + blink)
 *  - the cyan pulse ripple shown when the blocks snap into the grid
 */

export const planeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const eyeFragment = /* glsl */ `
  uniform vec2  uSize;      // plane size in world units
  uniform vec2  uEyeL;      // eye centres in plane space
  uniform vec2  uEyeR;
  uniform float uRadius;    // pill half width
  uniform float uHalfH;     // pill straight half length
  uniform float uBlink;     // 0 open … 1 closed
  uniform float uHappy;     // 0 pill … 1 crescent
  uniform float uIntensity; // 1 = normal, up to ~1.5 when delighted
  uniform vec3  uColor;     // fill at the rim
  uniform vec3  uCore;      // fill in the middle
  uniform vec3  uGlow;      // thin outer glow
  varying vec2 vUv;

  float sdPill(vec2 p, float h, float r) {
    p.y -= clamp(p.y, -h, h);
    return length(p) - r;
  }

  // Arc around +Y (an upside-down U): sc = (sin, cos) of half aperture.
  float sdArc(vec2 p, vec2 sc, float ra, float rb) {
    p.x = abs(p.x);
    return ((sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra)) - rb;
  }

  float eyeDist(vec2 p) {
    // Blink + anticipation squash: compress vertically.
    float sy = mix(1.0, 0.1, uBlink) * mix(1.0, 0.55, uHappy);
    float pill = sdPill(vec2(p.x, p.y / sy), uHalfH, uRadius);

    // Happy, curved crescent (^ ^)
    float ap = 1.12;
    float ra = uRadius * 1.28;
    float rb = uRadius * 0.40;
    float arc = sdArc(p + vec2(0.0, ra * 0.62 - uRadius * 0.25), vec2(sin(ap), cos(ap)), ra, rb);

    return mix(pill, arc, smoothstep(0.0, 1.0, uHappy));
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = min(eyeDist(p - uEyeL), eyeDist(p - uEyeR));

    // Crisp, resolution-independent edge (about one pixel of antialiasing).
    float aa = max(fwidth(d), 1e-5) * 0.8;
    float fill = 1.0 - smoothstep(-aa, aa, d);

    // Even pastel-cyan fill: a touch lighter in the middle, bluer at the rim.
    float depth = clamp(-d / (uRadius * 0.85), 0.0, 1.0);
    vec3 body = mix(uColor, uCore, smoothstep(0.0, 1.0, depth));
    body = mix(body, uCore, clamp(uIntensity - 1.0, 0.0, 1.0));

    // Tight blue glow hugging the edge (no wide bloom over the visor).
    float dd = max(d, 0.0);
    float glow = 0.6 * exp(-dd * 75.0) + 0.05 * exp(-dd * 16.0);
    glow *= 0.85 + 0.6 * (uIntensity - 1.0);
    vec2 edge = smoothstep(vec2(0.0), vec2(0.1), 0.5 - abs(vUv - 0.5));
    glow *= edge.x * edge.y;

    vec3 col = body * fill + uGlow * glow * (1.0 - fill);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export const rippleFragment = /* glsl */ `
  uniform float uProgress;  // 0 … 1
  uniform float uOpacity;
  uniform vec3  uColor;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float e = 1.0 - pow(1.0 - uProgress, 3.0);
    float R = mix(0.2, 0.94, e);
    float w = mix(0.075, 0.022, e);
    float ring = exp(-pow((r - R) / w, 2.0));
    float disc = (1.0 - smoothstep(0.0, R, r)) * 0.16;
    float fade = pow(1.0 - uProgress, 1.5);
    float a = (ring + disc) * fade * uOpacity * (1.0 - smoothstep(0.95, 1.0, r));
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

/** Additive Fresnel rim: the bright, thin-glass edges of the shell. */
export const fresnelVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

export const fresnelFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uPower;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float f = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), uPower);
    gl_FragColor = vec4(uColor * f * uIntensity, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Fresnel tint (normal blending): deepens the colour where the glass is seen edge-on. */
export const fresnelTintFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uPower;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float f = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), uPower);
    gl_FragColor = vec4(uColor, f * uIntensity);
    #include <colorspace_fragment>
  }
`;
