/**
 * Timing & easing for the companion.
 *
 * Everything is a pure function of time so a frame can be rendered at any
 * timestamp (deterministic, loop-safe, easy to record frame by frame).
 */

/** Seamless idle loop length (float, breathing glow, block orbit). */
export const IDLE_LOOP = 3;
/** Wake / click reaction length. */
export const REACTION_DURATION = 2;
/** Showcase timeline: 0–3 s idle, 3–5 s wake reaction, then loops. */
export const SHOWCASE_LOOP = IDLE_LOOP + REACTION_DURATION;

/** Blink happens once per idle loop. */
export const BLINK_AT = 1.8;
export const BLINK_DURATION = 0.24;

/** Head tilt during the reaction (degrees, clockwise = leaning toward the logo). */
export const TILT_DEGREES = 7;

export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const easeInOutSine = (x: number): number => -(Math.cos(Math.PI * x) - 1) / 2;
export const easeInOutCubic = (x: number): number =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const easeInOutQuint = (x: number): number =>
  x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
export const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3);

type Ease = (x: number) => number;

/** Eased 0 → 1 between times a and b. */
export function ramp(t: number, a: number, b: number, ease: Ease = easeInOutCubic): number {
  return ease(clamp01((t - a) / (b - a)));
}

/** Rises a → b, holds, falls c → d. */
export function envelope(
  t: number,
  a: number,
  b: number,
  c: number,
  d: number,
  easeIn: Ease = easeInOutCubic,
  easeOut: Ease = easeInOutCubic,
): number {
  return ramp(t, a, b, easeIn) * (1 - ramp(t, c, d, easeOut));
}

/** Natural blink: quick close, slightly slower open. Returns 0 (open) … 1 (closed). */
export function blinkAmount(idleTime: number): number {
  if (idleTime < 0) return 0;
  const x = (idleTime - BLINK_AT) / BLINK_DURATION;
  if (x <= 0 || x >= 1) return 0;
  return x < 0.4 ? easeInOutSine(x / 0.4) : 1 - easeInOutSine((x - 0.4) / 0.6);
}

export interface ReactionState {
  /** 0…1 head tilt weight */
  tilt: number;
  /** 0…1 pill eyes → happy crescents */
  happy: number;
  /** 0…1 extra eye brightness */
  bright: number;
  /** 0…1 blocks travelling into the 2×2 grid */
  grid: number;
  /** 0…1 short flash at the moment the grid snaps */
  snap: number;
  /** ripple progress 0…1, or -1 when hidden */
  ripple: number;
}

export const IDLE_REACTION: ReactionState = {
  tilt: 0,
  happy: 0,
  bright: 0,
  grid: 0,
  snap: 0,
  ripple: -1,
};

/** Moment (seconds into the reaction) the blocks lock into the grid. */
export const SNAP_AT = 0.66;

/**
 * Wake reaction choreography, `r` = seconds since the reaction started.
 *
 *  0.00–0.45  head tilts in            1.30–1.95  head returns
 *  0.08–0.36  eyes → crescents         1.32–1.80  eyes return
 *  0.14–0.66  blocks fly into 2×2      1.22–1.92  blocks return to orbit
 *  0.66       snap: cyan pulse + ripple
 */
export function reactionState(r: number): ReactionState {
  if (r < 0 || r >= REACTION_DURATION) return IDLE_REACTION;

  const tilt = envelope(r, 0.0, 0.45, 1.3, 1.95);
  const happy = envelope(r, 0.08, 0.36, 1.32, 1.8);
  const grid = envelope(r, 0.14, SNAP_AT, 1.22, 1.92, easeInOutQuint, easeInOutCubic);

  const s = (r - SNAP_AT) / 0.55;
  const snap = s <= 0 || s >= 1 ? 0 : s < 0.12 ? easeOutCubic(s / 0.12) : Math.pow(1 - (s - 0.12) / 0.88, 2);

  const rp = (r - SNAP_AT) / 0.8;
  const ripple = rp >= 0 && rp < 1 ? rp : -1;

  return { tilt, happy, bright: happy, grid, snap, ripple };
}

export interface ResolvedTime {
  /** Idle phase in loops (1.0 = one full 3 s idle cycle). Drives float, glow and orbit. */
  phase: number;
  /** Seconds inside the current idle loop (for the blink), -1 when not idling. */
  idleTime: number;
  /** Seconds since the reaction started, -1 when no reaction is playing. */
  reaction: number;
}

/**
 * Showcase mode maps 0–3 s to one idle loop and 3–5 s to the reaction, while the
 * float / orbit phase completes exactly one more cycle during the reaction, so
 * the whole 5 s timeline loops without a seam.
 */
export function resolveShowcaseTime(t: number): ResolvedTime {
  const tau = ((t % SHOWCASE_LOOP) + SHOWCASE_LOOP) % SHOWCASE_LOOP;
  if (tau < IDLE_LOOP) return { phase: tau / IDLE_LOOP, idleTime: tau, reaction: -1 };
  const r = tau - IDLE_LOOP;
  return { phase: 1 + r / REACTION_DURATION, idleTime: -1, reaction: r };
}
