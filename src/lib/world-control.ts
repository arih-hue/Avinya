type Listener = (running: boolean) => void;

const listeners = new Set<Listener>();
let running = true;

/** Lets scroll logic pause the WebGL loop when the canvas is fully covered. */
export function setWorldRunning(next: boolean) {
  if (next === running) return;
  running = next;
  listeners.forEach((l) => l(next));
}

export const getWorldRunning = () => running;

export function subscribeWorldRunning(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
