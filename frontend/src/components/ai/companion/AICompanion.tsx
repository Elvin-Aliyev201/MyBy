import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { CompanionScene, type CompanionBackground, type CompanionMode } from './CompanionScene';

export interface AICompanionProps {
  /** 'light' (#F2F5F9, default), 'chroma' (key green), 'transparent' or any hex colour. */
  background?: CompanionBackground;
  /**
   * 'interactive' (default): calm idle loop, wake reaction on hover / tap / Enter.
   * 'showcase': fixed 5 s seamless timeline (0–3 s idle, 3–5 s wake) for recording.
   */
  mode?: CompanionMode;
  /** Soft contact shadow under the mascot (hidden automatically on chroma). */
  shadow?: boolean;
  /** Width & height of the widget. Number = px. Defaults to filling the parent. */
  size?: number | string;
  /** Honour the OS "reduce motion" setting (no float / orbit). Default true. */
  respectReducedMotion?: boolean;
  /** Freeze the internal clock (render frames yourself with the ref's renderAt). */
  paused?: boolean;
  /** Accessible name of the widget. */
  label?: string;
  /** Render as decorative canvas without button role when nested inside a button. */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
  onWake?: () => void;
}

export interface AICompanionHandle {
  /** Play the wake reaction (tilt, happy eyes, 2×2 grid snap). */
  wake(): void;
  /** Render a deterministic frame at time t (seconds) — for frame capture. */
  renderAt(t: number): void;
  /** In interactive mode, schedule the reaction at an explicit time (frame capture). */
  wakeAt(t: number): void;
  /** The underlying canvas (e.g. for canvas.captureStream()). */
  canvas(): HTMLCanvasElement | null;
}

/**
 * Frosted-glass 3D AI companion, rendered with Three.js.
 *
 *   <AICompanion size={320} onWake={() => openAssistant()} />
 */
export const AICompanion = forwardRef<AICompanionHandle, AICompanionProps>(function AICompanion(
  {
    background = 'light',
    mode = 'interactive',
    shadow = true,
    size = '100%',
    respectReducedMotion = true,
    paused = false,
    label = 'AI assistant',
    decorative = false,
    className,
    style,
    onWake,
  },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CompanionScene | null>(null);
  const onWakeRef = useRef(onWake);
  const initial = useRef({ background, mode, shadow, paused, respectReducedMotion });

  useEffect(() => {
    onWakeRef.current = onWake;
  }, [onWake]);

  // Create / dispose the Three.js scene.
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const init = initial.current;
    const scene = new CompanionScene(canvas, {
      background: init.background,
      mode: init.mode,
      shadow: init.shadow,
      reducedMotion: init.respectReducedMotion && reduce.matches,
      onWake: () => onWakeRef.current?.(),
    });
    sceneRef.current = scene;

    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      scene.setSize(width, height);
    });
    resize.observe(host);

    const visibility = new IntersectionObserver(([entry]) => scene.setActive(entry.isIntersecting));
    visibility.observe(host);

    const onReduce = (): void => scene.setOptions({ reducedMotion: initial.current.respectReducedMotion && reduce.matches });
    reduce.addEventListener('change', onReduce);

    if (!init.paused) scene.start();

    return () => {
      resize.disconnect();
      visibility.disconnect();
      reduce.removeEventListener('change', onReduce);
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Live prop updates.
  useEffect(() => {
    sceneRef.current?.setOptions({ background, mode, shadow });
  }, [background, mode, shadow]);

  useEffect(() => {
    initial.current.respectReducedMotion = respectReducedMotion;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sceneRef.current?.setOptions({ reducedMotion: respectReducedMotion && reduce });
  }, [respectReducedMotion]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (paused) scene.stop();
    else scene.start();
  }, [paused]);

  useImperativeHandle(
    ref,
    () => ({
      wake: () => sceneRef.current?.wake(),
      renderAt: (t: number) => sceneRef.current?.renderAt(t),
      wakeAt: (t: number) => sceneRef.current?.wakeAt(t),
      canvas: () => canvasRef.current,
    }),
    [],
  );

  const local = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>): void => {
    if (e.pointerType !== 'mouse') return;
    const hit = sceneRef.current?.pointerMove(...local(e)) ?? false;
    e.currentTarget.style.cursor = hit && mode === 'interactive' ? 'pointer' : 'default';
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>): void => {
    sceneRef.current?.pointerDown(...local(e));
  };

  const onPointerLeave = (e: PointerEvent<HTMLDivElement>): void => {
    sceneRef.current?.pointerLeave();
    e.currentTarget.style.cursor = 'default';
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      sceneRef.current?.wake();
    }
  };

  const dimension = typeof size === 'number' ? `${size}px` : size;

  return (
    <div
      ref={hostRef}
      className={className}
      role={decorative ? undefined : 'button'}
      tabIndex={decorative ? undefined : 0}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
      onPointerMove={decorative ? undefined : onPointerMove}
      onPointerDown={decorative ? undefined : onPointerDown}
      onPointerLeave={decorative ? undefined : onPointerLeave}
      onKeyDown={decorative ? undefined : onKeyDown}
      style={{
        position: 'relative',
        width: dimension,
        height: dimension,
        outline: 'none',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        ...style,
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  );
});
