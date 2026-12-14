import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_HISTORY = 50;

export interface UseBuilderHistoryResult<T> {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  pushSnapshot: (prevDoc: T, nextDoc: T) => void;
  resetHistory: (initialValue?: T) => void;
  historyIndex: number;
  historyLength: number;
}

function isEditableElement(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : document.activeElement;
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return Boolean(el.closest('[contenteditable="true"]'));
}

export function useBuilderHistory<T>(
  value: T,
  onApply: (next: T) => void,
): UseBuilderHistoryResult<T> {
  const [state, setState] = useState<{ stack: T[]; index: number }>(() => ({
    stack: [structuredClone(value)],
    index: 0,
  }));

  const valueRef = useRef(value);
  valueRef.current = value;

  const onApplyRef = useRef(onApply);
  onApplyRef.current = onApply;

  const stackRef = useRef(state);
  stackRef.current = state;

  const pushSnapshot = useCallback((prevDoc: T, nextDoc: T) => {
    setState((curr) => {
      const base = curr.stack.slice(0, curr.index + 1);
      if (base.length === 0) {
        base.push(structuredClone(prevDoc));
      } else {
        base[base.length - 1] = structuredClone(prevDoc);
      }
      base.push(structuredClone(nextDoc));
      const trimmed =
        base.length > MAX_HISTORY ? base.slice(base.length - MAX_HISTORY) : base;
      return {
        stack: trimmed,
        index: trimmed.length - 1,
      };
    });
  }, []);

  const resetHistory = useCallback((initialValue?: T) => {
    const seed = initialValue !== undefined ? initialValue : valueRef.current;
    setState({
      stack: [structuredClone(seed)],
      index: 0,
    });
  }, []);

  const undo = useCallback(() => {
    const curr = stackRef.current;
    if (curr.index <= 0) return;
    const nextIndex = curr.index - 1;
    const target = structuredClone(curr.stack[nextIndex]);
    setState({ stack: curr.stack, index: nextIndex });
    onApplyRef.current(target);
  }, []);

  const redo = useCallback(() => {
    const curr = stackRef.current;
    if (curr.index >= curr.stack.length - 1) return;
    const nextIndex = curr.index + 1;
    const target = structuredClone(curr.stack[nextIndex]);
    setState({ stack: curr.stack, index: nextIndex });
    onApplyRef.current(target);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod || event.altKey) return;
      if (isEditableElement(event.target) || isEditableElement(document.activeElement)) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        if (stackRef.current.index > 0) {
          event.preventDefault();
          undo();
        }
      } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
        if (stackRef.current.index < stackRef.current.stack.length - 1) {
          event.preventDefault();
          redo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  return {
    canUndo: state.index > 0,
    canRedo: state.index < state.stack.length - 1,
    undo,
    redo,
    pushSnapshot,
    resetHistory,
    historyIndex: state.index,
    historyLength: state.stack.length,
  };
}
