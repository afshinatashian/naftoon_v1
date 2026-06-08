import { useEffect, useRef, useState } from 'react';

export type AutosaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

interface UseAutosaveOptions<T> {
  value: T;
  enabled?: boolean;
  delay?: number;
  isEqual?: (a: T, b: T) => boolean;
  onSave: (value: T) => Promise<void>;
}

export function useAutosave<T>({ value, enabled = true, delay = 1500, isEqual, onSave }: UseAutosaveOptions<T>) {
  const [state, setState] = useState<AutosaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const lastSavedRef = useRef<T>(value);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(onSave);
  const isEqualRef = useRef(isEqual);

  useEffect(() => {
    onSaveRef.current = onSave;
    isEqualRef.current = isEqual;
  });

  useEffect(() => {
    if (!enabled) return;
    const eq = isEqualRef.current ?? ((a, b) => JSON.stringify(a) === JSON.stringify(b));
    if (eq(value, lastSavedRef.current)) return;
    setState('pending');
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(async () => {
      setState('saving');
      setError(null);
      try {
        await onSaveRef.current(value);
        lastSavedRef.current = value;
        setLastSavedAt(new Date());
        setState('saved');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to save');
        setState('error');
      }
    }, delay);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [value, enabled, delay]);

  // Auto-reset "saved" indicator after a moment.
  useEffect(() => {
    if (state !== 'saved') return;
    const t = setTimeout(() => setState('idle'), 2500);
    return () => clearTimeout(t);
  }, [state]);

  const reset = (v: T) => {
    lastSavedRef.current = v;
    setState('idle');
  };

  return { state, error, lastSavedAt, reset };
}
