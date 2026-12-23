import { useEffect } from 'react';

/**
 * One delegated listener for the whole app: any element with
 * `data-glass-pointer` gets --gx / --gy (percent) so its specular
 * highlight follows the cursor.
 */
export function useGlassPointer() {
  useEffect(() => {
    if (window.matchMedia?.('(pointer: coarse)').matches) return;
    let frame = 0;
    let target: HTMLElement | null = null;
    let lastX = 0;
    let lastY = 0;

    const apply = () => {
      frame = 0;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const x = ((lastX - rect.left) / rect.width) * 100;
      const y = ((lastY - rect.top) / rect.height) * 100;
      target.style.setProperty('--gx', `${x.toFixed(1)}%`);
      target.style.setProperty('--gy', `${y.toFixed(1)}%`);
    };

    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>('[data-glass-pointer]') ?? null;
      if (target && target !== el) {
        target.style.removeProperty('--gx');
        target.style.removeProperty('--gy');
      }
      target = el;
      lastX = event.clientX;
      lastY = event.clientY;
      if (target && !frame) frame = window.requestAnimationFrame(apply);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
}
