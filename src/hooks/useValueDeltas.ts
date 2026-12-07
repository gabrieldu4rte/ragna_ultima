import { useEffect, useRef, useState } from 'react';

export interface Delta {
  id: number;
  amount: number;
}

const POPUP_LIFETIME_MS = 1400;

/** Emite um "popup" sempre que o valor observado muda (números de dano/cura flutuantes). */
export function useValueDeltas(value: number): Delta[] {
  const previous = useRef(value);
  const counter = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const [deltas, setDeltas] = useState<Delta[]>([]);

  useEffect(() => {
    const amount = value - previous.current;
    previous.current = value;
    if (amount === 0) return;
    const id = ++counter.current;
    setDeltas((list) => [...list, { id, amount }]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setDeltas((list) => list.filter((d) => d.id !== id));
    }, POPUP_LIFETIME_MS);
    timers.current.add(timer);
  }, [value]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return deltas;
}
