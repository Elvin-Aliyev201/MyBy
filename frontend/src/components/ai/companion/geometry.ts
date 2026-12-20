import * as THREE from 'three';

/**
 * Body (head) dimensions in object space. `cy` lets the body sit a little
 * lower than the face features, matching the reference proportions.
 */
export const BODY = { w: 2.02, h: 2.09, d: 1.9, r: 0.5, cy: 0.025 } as const;

const half = new THREE.Vector3(BODY.w / 2, BODY.h / 2, BODY.d / 2);
const inner = new THREE.Vector3(half.x - BODY.r, half.y - BODY.r, half.z - BODY.r);

/** Height of a rounded-box face above its centre plane at (u, v). */
function faceHeight(u: number, v: number, hu: number, hv: number, hn: number, r: number): number {
  const du = Math.max(Math.abs(u) - (hu - r), 0);
  const dv = Math.max(Math.abs(v) - (hv - r), 0);
  const q = Math.min(du * du + dv * dv, r * r);
  return hn - r + Math.sqrt(r * r - q);
}

export type Face = 'front' | 'top' | 'right';

/**
 * Point on the body surface for face-local (u, v), pushed `offset` along the
 * surface normal.  front: (x, y) · top: (x, z) · right: (z, y)
 */
export function onSurface(face: Face, u: number, v: number, offset = 0, out = new THREE.Vector3()): THREE.Vector3 {
  const cy = BODY.cy;
  switch (face) {
    case 'front':
      out.set(u, v, faceHeight(u, v - cy, half.x, half.y, half.z, BODY.r));
      break;
    case 'top':
      out.set(u, cy + faceHeight(u, v, half.x, half.z, half.y, BODY.r), v);
      break;
    case 'right':
      out.set(faceHeight(u, v - cy, half.z, half.y, half.x, BODY.r), v, u);
      break;
  }
  if (offset !== 0) out.addScaledVector(surfaceNormal(out), offset);
  return out;
}

/** Outward normal of the rounded box at a surface point. */
export function surfaceNormal(p: THREE.Vector3, out = new THREE.Vector3()): THREE.Vector3 {
  const y = p.y - BODY.cy;
  out.set(
    p.x - THREE.MathUtils.clamp(p.x, -inner.x, inner.x),
    y - THREE.MathUtils.clamp(y, -inner.y, inner.y),
    p.z - THREE.MathUtils.clamp(p.z, -inner.z, inner.z),
  );
  if (out.lengthSq() < 1e-8) out.set(0, 0, 1);
  return out.normalize();
}

// ───────────────────────────────────────────── 2D outlines

/** Superellipse ("squircle") outline, Apple-style rounded rectangle. */
export function squirclePoints(w: number, h: number, n = 4, segments = 128): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    pts.push(
      new THREE.Vector2(
        (Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * w) / 2,
        (Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * h) / 2,
      ),
    );
  }
  return pts;
}

/** Polygon with filleted corners (quadratic arcs), closed. */
export function roundedPolygon(corners: Array<[number, number]>, radius: number | number[], segs = 10): THREE.Vector2[] {
  const pts = corners.map(([x, y]) => new THREE.Vector2(x, y));
  const out: THREE.Vector2[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const r0 = Array.isArray(radius) ? radius[i] : radius;
    const r = Math.min(r0, p0.distanceTo(p1) / 2, p2.distanceTo(p1) / 2);
    const a = p1.clone().add(p0.clone().sub(p1).normalize().multiplyScalar(r));
    const b = p1.clone().add(p2.clone().sub(p1).normalize().multiplyScalar(r));
    for (let k = 0; k <= segs; k++) {
      const t = k / segs;
      const it = 1 - t;
      out.push(
        new THREE.Vector2(
          it * it * a.x + 2 * it * t * p1.x + t * t * b.x,
          it * it * a.y + 2 * it * t * p1.y + t * t * b.y,
        ),
      );
    }
  }
  return out;
}

function bounds(poly: THREE.Vector2[]): THREE.Box2 {
  return new THREE.Box2().setFromPoints(poly);
}

// ───────────────────────────────────────────── surface-hugging parts

/**
 * Thin panel that hugs the curved shell: a dense grid over the outline's
 * bounding box, displaced onto the surface. Pair it with `polygonMask`.
 */
export function polygonPatch(face: Face, poly: THREE.Vector2[], offset: number): THREE.BufferGeometry {
  const box = bounds(poly);
  const size = box.getSize(new THREE.Vector2());
  const center = box.getCenter(new THREE.Vector2());
  const geo = new THREE.PlaneGeometry(size.x, size.y, 64, 64);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    onSurface(face, center.x + pos.getX(i), center.y + pos.getY(i), offset, p);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  // Top: v = +z (front) maps to plane +y, which flips handedness. Same for right.
  if (face !== 'front') flipWinding(geo);
  geo.computeVertexNormals();
  return geo;
}

/** White polygon on black over the polygon's bounding box (alphaMap for polygonPatch). */
export function polygonMask(poly: THREE.Vector2[], size = 512): THREE.CanvasTexture {
  const box = bounds(poly);
  const dim = box.getSize(new THREE.Vector2());
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  poly.forEach((q, i) => {
    const x = ((q.x - box.min.x) / dim.x) * size;
    const y = (1 - (q.y - box.min.y) / dim.y) * size;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

/** Tube through 3D points (seams, bezel lines). */
export function tubeThrough(points: THREE.Vector3[], radius: number, closed: boolean, segments = 360): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return new THREE.TubeGeometry(curve, segments, radius, 6, closed);
}

/** Closed tube along a 2D outline drawn on a face of the shell. */
export function surfaceOutline(face: Face, poly: THREE.Vector2[], offset: number, radius: number): THREE.TubeGeometry {
  return tubeThrough(
    poly.map((q) => onSurface(face, q.x, q.y, offset)),
    radius,
    true,
  );
}

/** Seam ring around the body at height y (+ slope · x, for a slightly tilted parting line). */
export function seamRing(y: number, offset: number, radius: number, slope = 0): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 220;
  const hx = BODY.w / 2 - BODY.r;
  const hz = BODY.d / 2 - BODY.r;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const p = roundedRectRay(Math.cos(a), Math.sin(a), hx, hz, BODY.r);
    const v = new THREE.Vector3(p.x, y + slope * p.x, p.y);
    v.addScaledVector(surfaceNormal(v), offset);
    pts.push(v);
  }
  return tubeThrough(pts, radius, true, 440);
}

function roundedRectRay(dx: number, dz: number, hx: number, hz: number, r: number): THREE.Vector2 {
  let lo = 0;
  let hi = 4;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    const x = Math.abs(dx * m) - hx;
    const z = Math.abs(dz * m) - hz;
    const outside = Math.hypot(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0) - r;
    if (outside > 0) hi = m;
    else lo = m;
  }
  return new THREE.Vector2(dx * lo, dz * lo);
}

/**
 * Glossy visor that wraps the curved front of the shell: a squircle
 * disc whose surface follows the shell plus a gentle pillow bulge.
 * UVs are planar over the squircle's bounding box (used by the eye shader).
 */
export function wrappedLens(
  cx: number,
  cy: number,
  w: number,
  h: number,
  n: number,
  lift: number,
  bulge: number,
  rings = 28,
  segments = 160,
): THREE.BufferGeometry {
  const rim = squirclePoints(w, h, n, segments);
  const positions: number[] = [];
  const uvs: number[] = [];
  const p = new THREE.Vector3();

  const push = (x: number, y: number, rho: number): void => {
    onSurface('front', cx + x, cy + y, 0, p);
    p.z += lift + bulge * Math.sqrt(Math.max(0, 1 - Math.pow(rho, 4)));
    positions.push(p.x, p.y, p.z);
    uvs.push(x / w + 0.5, y / h + 0.5);
  };

  push(0, 0, 0); // centre
  for (let i = 1; i <= rings; i++) {
    const rho = i / rings;
    for (const q of rim) push(q.x * rho, q.y * rho, rho);
  }

  const index: number[] = [];
  for (let j = 0; j < segments; j++) index.push(0, 1 + j, 1 + ((j + 1) % segments));
  for (let i = 1; i < rings; i++) {
    const a = 1 + (i - 1) * segments;
    const b = 1 + i * segments;
    for (let j = 0; j < segments; j++) {
      const j1 = (j + 1) % segments;
      index.push(a + j, b + j, b + j1, a + j, b + j1, a + j1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Points along the lens rim (for the thin bezel line). */
export function lensRim(cx: number, cy: number, w: number, h: number, n: number, lift: number): THREE.Vector3[] {
  return squirclePoints(w, h, n, 160).map((q) => {
    const v = onSurface('front', cx + q.x, cy + q.y);
    v.z += lift;
    return v;
  });
}

/** Extruded squircle slab with soft bevels; front face sits at z = 0. */
export function squircleSlab(w: number, h: number, depth: number, bevel: number, n = 4): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape(squirclePoints(w - bevel * 2, h - bevel * 2, n));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 8,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth - bevel);
  return geo;
}

function flipWinding(geo: THREE.BufferGeometry): void {
  const index = geo.index;
  if (!index) return;
  const arr = index.array as Uint16Array | Uint32Array;
  for (let i = 0; i < arr.length; i += 3) {
    const t = arr[i + 1];
    arr[i + 1] = arr[i + 2];
    arr[i + 2] = t;
  }
  index.needsUpdate = true;
}

// ───────────────────────────────────────────── textures

/** Radial gradient canvas texture (glows). */
export function radialTexture(stops: Array<[number, string]>, size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Grayscale radial falloff on black, for alphaMap (alpha is read from the green channel). */
export function radialAlpha(stops: Array<[number, number]>, size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) {
    const v = Math.round(a * 255);
    g.addColorStop(o, `rgb(${v},${v},${v})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
