import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  BODY,
  lensRim,
  onSurface,
  polygonMask,
  polygonPatch,
  radialAlpha,
  radialTexture,
  roundedPolygon,
  seamRing,
  squircleSlab,
  surfaceNormal,
  surfaceOutline,
  tubeThrough,
  wrappedLens,
} from './geometry';
import { createStudioEnvironment } from './environment';
import { eyeFragment, fresnelFragment, fresnelTintFragment, fresnelVertex, planeVertex, rippleFragment } from './shaders';
import {
  IDLE_LOOP,
  REACTION_DURATION,
  TILT_DEGREES,
  blinkAmount,
  reactionState,
  resolveShowcaseTime,
  type ResolvedTime,
} from './timeline';

export type CompanionMode = 'interactive' | 'showcase';
/** 'light' = #F2F5F9, 'chroma' = key green, 'transparent', or any CSS hex colour. */
export type CompanionBackground = 'light' | 'chroma' | 'transparent' | (string & {});

export interface CompanionOptions {
  background: CompanionBackground;
  mode: CompanionMode;
  shadow: boolean;
  reducedMotion: boolean;
  maxPixelRatio: number;
  onWake?: () => void;
}

export const DEFAULT_OPTIONS: CompanionOptions = {
  background: 'light',
  mode: 'interactive',
  shadow: true,
  reducedMotion: false,
  maxPixelRatio: 2,
};

const COLORS = {
  light: '#F2F5F9',
  chroma: '#00B140',
  shell: '#B6D3F3',
  shellAttenuation: '#6698D3',
  core: '#0D1838',
  bezel: '#3566DA',
  screen: '#05080F',
  panel: '#D5E4FC',
  edge: '#6C9AF2',
  seam: '#3E6FE2',
  ear: '#3F70E4',
  eye: '#74CDFC',
  eyeCore: '#AEF3FB',
  eyeGlow: '#2D7FD6',
  glow: '#3FD8FF',
  cubeAttenuation: '#6FA9F2',
  shadow: '#33476F',
} as const;

/** Static 3/4 pose of the head (camera never moves). */
const HEAD_POSE = new THREE.Euler(0.26, -0.4, -0.03);
const CAMERA_FOV = 28;
const CAMERA_Z = 9.6;

/** 2×2 "modular logo" formation. */
const GRID_CENTER = new THREE.Vector3(0.2, 1.76, 0.35);
const GRID_CELL = 0.24;
const GRID_GAP = 0.05;
const GRID_POSE = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.26, -0.4, 0));

interface CubeSpec {
  anchor: THREE.Vector3;
  size: number;
  pose: THREE.Euler;
  orbit: THREE.Vector3;
  phase: number;
  slot: [number, number];
  tint: string;
}

const CUBES: CubeSpec[] = [
  { anchor: new THREE.Vector3(-1.32, 0.85, 0.12), size: 0.15, pose: new THREE.Euler(0.5, 0.66, 0.2), orbit: new THREE.Vector3(0.07, 0.05, 0.06), phase: 0.0, slot: [-1, 1], tint: '#9DBDFF' },
  { anchor: new THREE.Vector3(-1.35, 0.5, 0.3), size: 0.255, pose: new THREE.Euler(0.5, 0.8, -0.15), orbit: new THREE.Vector3(0.055, 0.065, 0.05), phase: 1.7, slot: [-1, -1], tint: '#9EDCFF' },
  { anchor: new THREE.Vector3(1.11, 1.25, -0.1), size: 0.15, pose: new THREE.Euler(0.6, -0.72, 0.15), orbit: new THREE.Vector3(0.07, 0.05, 0.06), phase: 3.2, slot: [1, 1], tint: '#B5E6FF' },
  { anchor: new THREE.Vector3(1.37, 1.05, 0.14), size: 0.29, pose: new THREE.Euler(0.55, -0.78, 0.1), orbit: new THREE.Vector3(0.055, 0.06, 0.05), phase: 4.8, slot: [1, -1], tint: '#8DB2FF' },
];

interface CubeRuntime {
  spec: CubeSpec;
  mesh: THREE.Mesh;
  baseQuat: THREE.Quaternion;
  gridPos: THREE.Vector3;
}

const TAU = Math.PI * 2;
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _e1 = new THREE.Euler();

/**
 * Framework-agnostic Three.js scene for the companion. The React wrapper
 * (AICompanion.tsx) only owns the canvas, sizing and pointer events.
 */
export class CompanionScene {
  readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
  private readonly pmrem: THREE.PMREMGenerator;
  private opts: CompanionOptions;

  // hierarchy
  private readonly root = new THREE.Group(); // float
  private readonly tilt = new THREE.Group(); // reaction tilt
  private readonly head = new THREE.Group(); // static 3/4 pose
  private shell!: THREE.Mesh;
  private screen!: THREE.Mesh;
  private eyes!: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private glowMat!: THREE.MeshBasicMaterial;
  private glowSprites: THREE.Sprite[] = [];
  private ledMats: THREE.MeshBasicMaterial[] = [];
  private ledHalos: THREE.Sprite[] = [];
  private cubeMats: THREE.MeshPhysicalMaterial[] = [];
  private cubes: CubeRuntime[] = [];
  private ripple!: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private shadow!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private backdrop!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  // state
  private cssHeight = 1;
  private rafId = 0;
  private running = false;
  private active = true;
  private clockOrigin = performance.now();
  private lastTime = 0;
  private reactionStart: number | null = null;
  private hovering = false;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();

  constructor(canvas: HTMLCanvasElement, options: Partial<CompanionOptions> = {}) {
    this.opts = { ...DEFAULT_OPTIONS, ...options };

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = createStudioEnvironment(this.pmrem);
    this.scene.environmentIntensity = 1.0;

    this.camera.position.set(0, 0, CAMERA_Z);
    this.camera.lookAt(0, 0, 0);

    this.buildLights();
    this.buildBackdrop();
    this.buildShadow();
    this.buildHead();
    this.buildCubes();
    this.buildRipple();

    this.root.add(this.tilt);
    this.tilt.add(this.head);
    this.head.rotation.copy(HEAD_POSE);
    this.scene.add(this.root);

    this.applyBackground();
    this.setSize(canvas.clientWidth || 300, canvas.clientHeight || 300);
    this.renderAt(0);
  }

  // ───────────────────────────────────────────── build

  private buildLights(): void {
    // The studio environment does most of the work; these add direction.
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#b9c5dc', 0.35));

    const key = new THREE.DirectionalLight('#ffffff', 1.25);
    key.position.set(-3.5, 6, 5);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#d8e8ff', 0.5);
    rim.position.set(5, 2, -4);
    this.scene.add(rim);
  }

  /** Visible backdrop for chroma / custom colours; the glass still refracts the neutral studio colour. */
  private buildBackdrop(): void {
    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }),
    );
    this.backdrop.position.z = -8;
    this.backdrop.renderOrder = -100;
    this.scene.add(this.backdrop);
  }

  private buildShadow(): void {
    const tex = radialAlpha([
      [0, 1],
      [0.2, 0.8],
      [0.45, 0.4],
      [0.7, 0.12],
      [1, 0],
    ]);
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: COLORS.shadow,
        alphaMap: tex,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.shadow.position.set(0, -1.86, -0.6);
    this.shadow.renderOrder = -50;
    this.scene.add(this.shadow);
  }

  private buildHead(): void {
    const { w, h, d, r, cy } = BODY;

    // Dark inner chassis, seen through the frosted shell.
    // (sits behind the visor; the rim, top and chin stay light and frosted)
    const core = new THREE.Mesh(
      new RoundedBoxGeometry(1.4, 1.37, d - 0.44, 6, 0.36),
      new THREE.MeshStandardMaterial({ color: COLORS.core, roughness: 0.9, metalness: 0, envMapIntensity: 0.3 }),
    );
    core.position.set(0.03, -0.065, -0.04);
    this.head.add(core);

    // Breathing cyan core light (opaque; seen softly through the glass).
    this.glowMat = new THREE.MeshBasicMaterial({ color: COLORS.glow, toneMapped: false });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 12), this.glowMat);
    glow.position.set(0.82, 0.8, 0.4);
    this.head.add(glow);

    // Frosted glass shell.
    this.shell = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 10, r),
      new THREE.MeshPhysicalMaterial({
        color: COLORS.shell,
        transmission: 0.9,
        roughness: 0.47,
        thickness: 0.5,
        ior: 1.26,
        attenuationColor: new THREE.Color(COLORS.shellAttenuation),
        attenuationDistance: 0.85,
        clearcoat: 0.35,
        clearcoatRoughness: 0.45,
        specularIntensity: 0.55,
        envMapIntensity: 1.0,
      }),
    );
    this.shell.position.y = cy;
    this.head.add(this.shell);

    // Edge-on glass reads deeper blue (more material in the line of sight).
    const rim = new THREE.Mesh(
      this.shell.geometry,
      new THREE.ShaderMaterial({
        vertexShader: fresnelVertex,
        fragmentShader: fresnelTintFragment,
        uniforms: {
          uColor: { value: new THREE.Color('#4C80D6') },
          uIntensity: { value: 0.42 },
          uPower: { value: 2.4 },
        },
        transparent: true,
        depthWrite: false,
      }),
    );
    rim.position.y = cy;
    rim.scale.setScalar(1.002);
    this.head.add(rim);

    // Cyan bloom inside the top-right corner, as in the reference.
    const glowTex = radialTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.3, 'rgba(255,255,255,0.5)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    const addGlow = (p: THREE.Vector3, sx: number, sy: number): void => {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: COLORS.glow,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          opacity: 0.75,
        }),
      );
      sprite.position.copy(p);
      sprite.scale.set(sx, sy, 1);
      this.head.add(sprite);
      this.glowSprites.push(sprite);
    };
    addGlow(onSurface('right', 0.46, 0.74, 0.03), 0.26, 0.34);
    addGlow(onSurface('front', 0.92, 0.8, 0.03), 0.16, 0.22);

    this.buildPanels();
    this.buildFace();
    this.buildSideDetails();
  }

  private buildPanels(): void {
    const { w, h, r, cy } = BODY;
    const panelMat = (poly: THREE.Vector2[]): THREE.MeshPhysicalMaterial =>
      new THREE.MeshPhysicalMaterial({
        color: COLORS.panel,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.25,
        transparent: true,
        opacity: 0.12,
        alphaMap: polygonMask(poly),
        depthWrite: false,
      });
    const lineMat = new THREE.MeshPhysicalMaterial({
      color: COLORS.edge,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });
    const seamMat = new THREE.MeshPhysicalMaterial({
      color: COLORS.seam,
      roughness: 0.35,
      clearcoat: 1,
      transparent: true,
      opacity: 0.8,
    });

    // Top plate with the chamfered front-right corner.
    const top = roundedPolygon(
      [
        [-0.36, 0.84],
        [0.5, 0.84],
        [0.5, -0.72],
        [-0.36, -0.72],
      ],
      [0.12, 0.34, 0.12, 0.12],
    );
    const topMat = panelMat(top);
    topMat.opacity = 0.28;
    this.head.add(new THREE.Mesh(polygonPatch('top', top, 0.016), topMat));
    this.head.add(new THREE.Mesh(surfaceOutline('top', top, 0.008, 0.014), lineMat));

    // Chin plate, flaring out toward the bottom right.
    const chin = roundedPolygon(
      [
        [-0.34, -0.46],
        [0.36, -0.46],
        [0.37, -0.68],
        [0.43, -0.84],
        [0.45, -0.99],
        [-0.34, -0.99],
      ],
      [0.1, 0.1, 0.14, 0.12, 0.04, 0.04],
    );
    this.head.add(new THREE.Mesh(polygonPatch('front', chin, 0.014), panelMat(chin)));
    this.head.add(new THREE.Mesh(surfaceOutline('front', chin, 0.012, 0.011), lineMat));

    // Horizontal seam at eye level, all the way round.
    this.head.add(new THREE.Mesh(seamRing(0.195, 0.004, 0.009, 0.055), seamMat));

    // Vertical seam where the front cap meets the right side, running over the
    // top to the plate's chamfer. Cross-section of the rounded box at z = zs.
    const zs = 0.15;
    const ix = w / 2 - r;
    const iy = h / 2 - r;
    const iz = BODY.d / 2 - r;
    const rr = Math.sqrt(r * r - Math.max(0, zs - iz) ** 2) + 0.004;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = -Math.PI / 2 + 0.3 + (i / 14) * (Math.PI / 2 - 0.3);
      pts.push(new THREE.Vector3(ix + rr * Math.cos(a), cy - iy + rr * Math.sin(a), zs));
    }
    for (let i = 1; i < 10; i++) pts.push(new THREE.Vector3(ix + rr, cy - iy + (i / 10) * 2 * iy, zs));
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2);
      pts.push(new THREE.Vector3(ix + rr * Math.cos(a), cy + iy + rr * Math.sin(a), zs));
    }
    this.head.add(new THREE.Mesh(tubeThrough(pts, 0.009, false, 200), seamMat));
  }

  private buildFace(): void {
    const cx = 0.055;
    const cy = 0.265;
    const lw = 1.44;
    const lh = 0.95;
    const n = 3.0;
    const lift = 0.016;
    const bulge = 0.05;

    // Glossy black visor that wraps the shell's curvature.
    const lens = wrappedLens(cx, cy, lw, lh, n, lift, bulge);
    this.screen = new THREE.Mesh(
      lens,
      new THREE.MeshPhysicalMaterial({
        color: COLORS.screen,
        roughness: 0.12,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.1,
      }),
    );
    this.head.add(this.screen);

    // Thin bright blue rim around the visor.
    this.head.add(
      new THREE.Mesh(
        tubeThrough(lensRim(cx, cy, lw + 0.01, lh + 0.01, n, lift - 0.004), 0.011, true, 320),
        new THREE.MeshPhysicalMaterial({
          color: COLORS.bezel,
          roughness: 0.22,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
        }),
      ),
    );

    // Eyes: SDF shader on a copy of the visor surface.
    this.eyes = new THREE.Mesh(
      lens,
      new THREE.ShaderMaterial({
        vertexShader: planeVertex,
        fragmentShader: eyeFragment,
        uniforms: {
          uSize: { value: new THREE.Vector2(lw, lh) },
          uEyeL: { value: new THREE.Vector2(-0.335, 0.0) },
          uEyeR: { value: new THREE.Vector2(0.335, 0.025) },
          uRadius: { value: 0.1 },
          uHalfH: { value: 0.076 },
          uBlink: { value: 0 },
          uHappy: { value: 0 },
          uIntensity: { value: 1 },
          uColor: { value: new THREE.Color(COLORS.eye) },
          uCore: { value: new THREE.Color(COLORS.eyeCore) },
          uGlow: { value: new THREE.Color(COLORS.eyeGlow) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.eyes.position.z = 0.002;
    this.head.add(this.eyes);
  }

  private buildSideDetails(): void {
    // Big translucent "ear" button on the right side.
    const ear = new THREE.Mesh(
      squircleSlab(0.5, 0.6, 0.1, 0.06, 3.4),
      new THREE.MeshPhysicalMaterial({
        color: COLORS.ear,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.18,
        emissive: new THREE.Color('#1F4FD0'),
        emissiveIntensity: 0.12,
      }),
    );
    // Sits on the rounded front-right edge, facing diagonally out.
    const earCenter = onSurface('right', 0.3, 0.24, 0);
    const earNormal = new THREE.Vector3(1, 0, 0.5).normalize();
    ear.position.copy(earCenter).addScaledVector(earNormal, 0.09);
    ear.lookAt(_v1.copy(ear.position).add(earNormal));
    this.head.add(ear);
    // frosted, lighter face plate on the button
    const earFace = new THREE.Mesh(
      squircleSlab(0.36, 0.46, 0.01, 0.02, 3.4),
      new THREE.MeshPhysicalMaterial({
        color: '#88AAEC',
        roughness: 0.4,
        clearcoat: 0.6,
        clearcoatRoughness: 0.35,
      }),
    );
    earFace.position.set(0, 0, 0.012);
    ear.add(earFace);

    // Vents: three short slits on the right side, rising toward the back.
    const ventMat = new THREE.MeshPhysicalMaterial({ color: COLORS.seam, roughness: 0.35, clearcoat: 1 });
    const ventDir = new THREE.Vector3(0, 0.14, -1).normalize();
    for (let i = 0; i < 3; i++) {
      const vent = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.12, 4, 8), ventMat);
      vent.position.copy(onSurface('right', -0.2, -0.36 - i * 0.07, 0.003));
      vent.quaternion.setFromUnitVectors(_v2.set(0, 1, 0), ventDir);
      this.head.add(vent);
    }

    // Status LEDs.
    const halo = radialTexture([
      [0, 'rgba(255,255,255,0.9)'],
      [0.3, 'rgba(255,255,255,0.3)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    const addLed = (u: number, v: number, len: number, radius: number, haloSize: number, tilt = 0): void => {
      const mat = new THREE.MeshBasicMaterial({ color: COLORS.eye, toneMapped: false });
      const led = new THREE.Mesh(new THREE.CapsuleGeometry(radius, len, 4, 10), mat);
      const p = onSurface('front', u, v, 0.006);
      led.position.copy(p);
      led.lookAt(_v1.copy(p).add(surfaceNormal(p)));
      led.rotateX(Math.PI / 2);
      led.rotateZ(tilt);
      this.head.add(led);
      this.ledMats.push(mat);

      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: halo,
          color: COLORS.eye,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          opacity: 0.55,
        }),
      );
      sprite.position.copy(onSurface('front', u, v, 0.03));
      sprite.scale.setScalar(haloSize);
      this.head.add(sprite);
      this.ledHalos.push(sprite);
    };
    addLed(0.6, -0.51, 0.045, 0.014, 0.16);
    addLed(-0.6, -0.66, 0.02, 0.009, 0.08, 0.6);
    addLed(-0.54, -0.585, 0.02, 0.008, 0.07, 0.6);
  }

  private buildCubes(): void {
    // Rounded glass blocks. An opaque, back-facing inner shell is refracted
    // through the glass so the far edges read through it, like real glass.
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#86BDF6',
      side: THREE.BackSide,
      roughness: 0.18,
      envMapIntensity: 1.5,
    });
    const cubeMaterial = (tint: string): THREE.MeshPhysicalMaterial =>
      new THREE.MeshPhysicalMaterial({
        color: tint,
        transmission: 0.95,
        roughness: 0.03,
        thickness: 0.7,
        ior: 1.5,
        attenuationColor: new THREE.Color(COLORS.cubeAttenuation),
        attenuationDistance: 0.4,
        clearcoat: 0.6,
        clearcoatRoughness: 0.1,
        specularIntensity: 0.6,
        emissive: new THREE.Color(COLORS.glow),
        emissiveIntensity: 0.05,
        envMapIntensity: 1.0,
      });
    const rimMat = new THREE.ShaderMaterial({
      vertexShader: fresnelVertex,
      fragmentShader: fresnelFragment,
      uniforms: {
        uColor: { value: new THREE.Color('#A8E6FF') },
        uIntensity: { value: 0.3 },
        uPower: { value: 2.4 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const geo = new RoundedBoxGeometry(1, 1, 1, 5, 0.14);
    const offset = (GRID_CELL + GRID_GAP) / 2;

    for (const spec of CUBES) {
      const mat = cubeMaterial(spec.tint);
      this.cubeMats.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      const rim = new THREE.Mesh(geo, rimMat);
      rim.scale.setScalar(1.01);
      mesh.add(rim);
      const inner = new THREE.Mesh(geo, innerMat);
      inner.scale.setScalar(0.94);
      mesh.add(inner);
      mesh.scale.setScalar(spec.size);
      const gridPos = new THREE.Vector3(spec.slot[0] * offset, spec.slot[1] * offset, 0)
        .applyQuaternion(GRID_POSE)
        .add(GRID_CENTER);
      this.cubes.push({ spec, mesh, baseQuat: new THREE.Quaternion().setFromEuler(spec.pose), gridPos });
      this.scene.add(mesh);
    }
  }

  private buildRipple(): void {
    this.ripple = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.ShaderMaterial({
        vertexShader: planeVertex,
        fragmentShader: rippleFragment,
        uniforms: {
          uProgress: { value: 0 },
          uOpacity: { value: 0.55 },
          uColor: { value: new THREE.Color('#2FD6FF') },
        },
        transparent: true,
        depthWrite: false,
      }),
    );
    this.ripple.position.copy(GRID_CENTER).add(_v1.set(0, 0, -0.25));
    this.ripple.visible = false;
    this.scene.add(this.ripple);
  }

  // ───────────────────────────────────────────── public API

  setOptions(partial: Partial<CompanionOptions>): void {
    const prevBg = this.opts.background;
    this.opts = { ...this.opts, ...partial };
    if (partial.background !== undefined && partial.background !== prevBg) this.applyBackground();
    if (partial.maxPixelRatio !== undefined) this.setSize(this.renderer.domElement.clientWidth, this.cssHeight);
    if (partial.mode !== undefined) this.reactionStart = null;
    if (!this.running) this.renderAt(this.lastTime);
  }

  setSize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    this.cssHeight = h;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.opts.maxPixelRatio));
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // keep the full composition in frame on portrait containers
    this.camera.fov =
      aspect >= 1
        ? CAMERA_FOV
        : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2)) / aspect));
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderAt(this.lastTime);
  }

  /** Play the wake reaction (ignored while one is already playing). */
  wake(): void {
    if (this.opts.mode !== 'interactive') return;
    const now = this.running ? this.now() : this.lastTime;
    if (this.reactionStart !== null && now - this.reactionStart < REACTION_DURATION) return;
    this.reactionStart = now;
    this.opts.onWake?.();
  }

  /** Pointer in CSS px relative to the canvas. Returns true when over the mascot. */
  pointerMove(x: number, y: number): boolean {
    const hit = this.hitTest(x, y);
    if (hit && !this.hovering) this.wake();
    this.hovering = hit;
    return hit;
  }

  pointerDown(x: number, y: number): boolean {
    const hit = this.hitTest(x, y);
    if (hit) this.wake();
    return hit;
  }

  pointerLeave(): void {
    this.hovering = false;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clockOrigin = performance.now() - this.lastTime * 1000;
    const loop = (): void => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(loop);
      if (this.active && document.visibilityState === 'visible') this.renderAt(this.now());
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  /** Pause rendering while off-screen (driven by an IntersectionObserver). */
  setActive(active: boolean): void {
    this.active = active;
  }

  /**
   * Render one deterministic frame at time t (seconds). In showcase mode the
   * timeline is fixed (0–3 s idle, 3–5 s wake); in interactive mode the wake
   * reaction plays whenever wake() was called.
   */
  renderAt(t: number): void {
    this.lastTime = t;
    this.update(t);
    this.renderer.render(this.scene, this.camera);
  }

  /** Start a reaction at an explicit time (useful for frame-by-frame capture). */
  wakeAt(t: number): void {
    this.reactionStart = t;
  }

  dispose(): void {
    this.stop();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const m of mats) {
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
        m.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }

  // ───────────────────────────────────────────── internals

  private now(): number {
    return (performance.now() - this.clockOrigin) / 1000;
  }

  private hitTest(x: number, y: number): boolean {
    const el = this.renderer.domElement;
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    this.pointer.set((x / w) * 2 - 1, -(y / h) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObjects([this.shell, this.screen], false).length > 0;
  }

  private applyBackground(): void {
    const bg = this.opts.background;
    if (bg === 'transparent') {
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
      this.backdrop.visible = false;
      return;
    }
    const visible = bg === 'light' ? COLORS.light : bg === 'chroma' ? COLORS.chroma : bg;
    // Chroma: keep the glass refracting the neutral studio colour (no green spill),
    // and paint the key colour behind it.
    const refracted = bg === 'chroma' ? COLORS.light : visible;
    this.scene.background = new THREE.Color(refracted);
    this.renderer.setClearColor(refracted, 1);
    this.backdrop.visible = visible !== refracted;
    this.backdrop.material.color.set(visible);
  }

  private resolveTime(t: number): ResolvedTime {
    if (this.opts.mode === 'showcase') return resolveShowcaseTime(t);
    let reaction = -1;
    if (this.reactionStart !== null) {
      reaction = t - this.reactionStart;
      if (reaction >= REACTION_DURATION || reaction < 0) {
        if (reaction >= REACTION_DURATION) this.reactionStart = null;
        reaction = -1;
      }
    }
    const idleTime = ((t % IDLE_LOOP) + IDLE_LOOP) % IDLE_LOOP;
    return { phase: t / IDLE_LOOP, idleTime, reaction };
  }

  /** CSS pixels → world units on the z = 0 plane. */
  private pxToWorld(px: number): number {
    const visibleH = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    return (px * visibleH) / this.cssHeight;
  }

  private update(t: number): void {
    const { phase, idleTime, reaction } = this.resolveTime(t);
    const rs = reactionState(reaction);
    const motion = this.opts.reducedMotion ? 0 : 1;
    const a = phase * TAU;
    const breath = 0.5 - 0.5 * Math.cos(a);

    // Weightless hover: ±4 CSS px sine.
    const amp = this.pxToWorld(4) * motion;
    const floatY = Math.sin(a) * amp;
    this.root.position.y = floatY;

    // Curious head tilt.
    this.tilt.rotation.z = -THREE.MathUtils.degToRad(TILT_DEGREES) * rs.tilt * (motion ? 1 : 0.4);

    // Eyes.
    const u = this.eyes.material.uniforms;
    u.uBlink.value = blinkAmount(idleTime) * (1 - rs.happy);
    u.uHappy.value = rs.happy;
    u.uIntensity.value = 0.97 + 0.06 * breath + 0.45 * rs.bright + 0.1 * rs.snap;

    // Breathing cyan core + LEDs.
    this.glowMat.color.set(COLORS.glow).multiplyScalar(0.55 + 0.75 * breath + 1.4 * rs.snap);
    for (const g of this.glowSprites) g.material.opacity = 0.45 + 0.3 * breath + 0.45 * rs.snap;
    const led = 0.75 + 0.35 * breath + 0.6 * rs.snap;
    for (const m of this.ledMats) m.color.set(COLORS.eye).multiplyScalar(led);
    for (const s of this.ledHalos) s.material.opacity = 0.35 + 0.3 * breath + 0.3 * rs.snap;

    // Glass micro-blocks: gentle local orbits ↔ 2×2 grid.
    for (const m of this.cubeMats) m.emissiveIntensity = 0.05 + 0.05 * breath + 0.75 * rs.snap;
    const w = rs.grid;
    for (const c of this.cubes) {
      const { spec } = c;
      const ca = a + spec.phase;
      const orbit = _v1
        .set(Math.cos(ca) * spec.orbit.x, Math.sin(ca) * spec.orbit.y, Math.sin(ca + 0.9) * spec.orbit.z)
        .multiplyScalar(motion)
        .add(spec.anchor);
      orbit.y += floatY * 0.35;

      const idleQuat = _q1
        .setFromEuler(_e1.set(Math.sin(ca) * 0.16 * motion, Math.cos(ca) * 0.2 * motion, 0))
        .premultiply(c.baseQuat);

      if (w <= 0) {
        c.mesh.position.copy(orbit);
        c.mesh.quaternion.copy(idleQuat);
        c.mesh.scale.setScalar(spec.size);
        continue;
      }

      // Arc over the head: quadratic Bézier orbit → control → grid slot.
      const target = _v2.copy(c.gridPos);
      target.y += floatY * 0.6;
      const mid = _v3.copy(orbit).add(target).multiplyScalar(0.5);
      mid.y += 0.42;
      mid.z += 0.4;
      const iw = 1 - w;
      c.mesh.position.set(
        iw * iw * orbit.x + 2 * iw * w * mid.x + w * w * target.x,
        iw * iw * orbit.y + 2 * iw * w * mid.y + w * w * target.y,
        iw * iw * orbit.z + 2 * iw * w * mid.z + w * w * target.z,
      );
      c.mesh.quaternion.copy(idleQuat).slerp(GRID_POSE, w);
      c.mesh.scale.setScalar(THREE.MathUtils.lerp(spec.size, GRID_CELL, w) * (1 + 0.05 * rs.snap));
    }

    // Pulse ripple.
    this.ripple.visible = rs.ripple >= 0;
    this.ripple.material.uniforms.uProgress.value = Math.max(rs.ripple, 0);
    this.ripple.position.y = GRID_CENTER.y + floatY * 0.6;

    // Contact shadow breathes with the float.
    this.shadow.visible = this.opts.shadow && this.opts.background !== 'chroma';
    const k = amp > 0 ? floatY / amp : 0;
    this.shadow.scale.set(2.6 * (1 - 0.045 * k), 0.46 * (1 - 0.045 * k), 1);
    this.shadow.material.opacity = 0.26 * (1 - 0.12 * k);
  }
}
