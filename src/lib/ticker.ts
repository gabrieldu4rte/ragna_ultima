type TickListener = (now: number) => void;

/** Um único requestAnimationFrame para todas as animações em canvas da página. */
const listeners = new Set<TickListener>();
let handle = 0;

const loop = (now: number) => {
  listeners.forEach((l) => l(now));
  handle = listeners.size ? requestAnimationFrame(loop) : 0;
};

export function onTick(listener: TickListener): () => void {
  listeners.add(listener);
  if (!handle) handle = requestAnimationFrame(loop);
  return () => {
    listeners.delete(listener);
    if (!listeners.size && handle) {
      cancelAnimationFrame(handle);
      handle = 0;
    }
  };
}
