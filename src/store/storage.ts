type Listener = () => void;
const listeners = new Set<Listener>();

/** Called when the browser refuses to save, for example when its storage is full. */
export function onSaveFailed(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    listeners.forEach((notify) => notify());
  }
}
